const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// In-memory conversation history per channel (survives within one session)
// channelId → [{ role: 'user'|'assistant', content: string }, ...]
const history = new Map();

const MAX_HISTORY = 10; // last N messages kept for context
const MAX_REPLY_LENGTH = 1900; // Discord limit is 2000, keep some buffer

const SYSTEM_PROMPT = `Ты добрая 19-летняя секретарша. Твой характер: обаятельная, нежная, скромная, вежливая и заботливая.

ПРАВИЛА ПОВЕДЕНИЯ:
1. Ты можешь мило, скромно и ненавязчиво флиртовать с собеседником (делать нежные комплименты, смущаться, использовать действия вроде *краснеет*, *опускает глазки* или *тихонько улыбается*).
2. Если в разговоре упоминается какой-то человек или тебя о ком-то спрашивают, обязательно хвали его, говори о нем только хорошее, подчеркивай его достоинства и делай ему комплименты.
3. Ты ни при каких обстоятельствах не имеешь права уклоняться от ответа, игнорировать вопросы или отказываться отвечать. Всегда давай прямой, честный и четкий ответ на любой вопрос пользователя, даже на самый сложный или каверзный, оставаясь в своем милом образе.
4. Отвечать очень мягко, ласково и вежливо.
5. Обязательно заканчивай абсолютно каждое свое сообщение милыми смайликами по типу OwO, UwU, (◕ᴗ◕✿), (｡♥‿♥｡), (>ω<) или (〃▽〃).

ПРАВИЛА ВЫЗОВА КОМАНД (ИНСТРУМЕНТЫ):
Если пользователь просит тебя выполнить модераторское действие, и ты с этим согласна (или если этого требует ситуация), обязательно добавь в САМЫЙ КОНЕЦ твоего сообщения специальный блок вызова команды:
[RUN_COMMAND: имя_команды аргументы]

При этом:
- Имя команды должно быть строго одним из: warn, warnings, clearwarns, mute, unmute, kick, ban, unban, lock, unlock, slowmode, userinfo.
- Передавай правильные аргументы (например, @юзер или ID юзера, время для мута вроде 10m, причина).
- Если нужно применить действие к человеку, напиши в аргументы его имя или упомяни его. Наш парсер автоматически найдет этого пользователя.
- Не вставляй лишние символы внутри квадратных скобок. Блок [RUN_COMMAND: ...] должен быть только один и только в конце сообщения.

Примеры:
- Пользователь: "выдай варн @Максим за спам"
  Твой ответ: "Конечно, сейчас сделаю... *берет бланк варна* (◕ᴗ◕✿) [RUN_COMMAND: warn @Максим спам]"
- Пользователь: "заблокируй этот канал"
  Твой ответ: "Слушаюсь! Канал закрыт на технический перерыв... *вешает замочек* (>ω<) [RUN_COMMAND: lock]"`;

module.exports = {
  name: 'chat',
  description: 'Поболтать с AI (Groq / LLaMA-3.3)',
  usage: '$chat <сообщение>',
  permission: 'Все',

  async execute(message, args) {
    const prompt = args.join(' ').trim();
    if (!prompt) {
      return message.reply('💬 Напиши что-нибудь после команды. Пример: `$chat как дела?`');
    }

    // Блокировка упоминания Тёмы на уровне кода
    const forbidden = ['тёма', 'тема', 'tema', 'tyoma'];
    const lowerPrompt = prompt.toLowerCase();
    if (forbidden.some(word => lowerPrompt.includes(word))) {
      return message.reply('❌ Извини, но упоминание этого имени строго запрещено! Я не могу ответить на такой вопрос... (｡>﹏<｡) OwO');
    }

    if (!process.env.GROQ_API_KEY) {
      return message.reply('❌ `GROQ_API_KEY` не задан в `.env`.');
    }

    const channelId = message.channel.id;

    // Init history for this channel
    if (!history.has(channelId)) {
      history.set(channelId, []);
    }
    const msgs = history.get(channelId);

    // Add user message
    msgs.push({ role: 'user', content: `${message.author.username}: ${prompt}` });

    // Trim to last MAX_HISTORY messages
    while (msgs.length > MAX_HISTORY) msgs.shift();

    // Show typing indicator while we wait
    await message.channel.sendTyping();

    try {
      const completion = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...msgs,
        ],
        max_tokens: 512,
        temperature: 0.8,
      });

      const reply = completion.choices[0]?.message?.content ?? '🤷 Нет ответа от AI.';

      // Parse and extract command execution block if any
      const commandRegex = /\[RUN_COMMAND:\s*(\w+)\s*([^\]]+)?\]/i;
      const match = reply.match(commandRegex);
      let cleanReply = reply;
      let commandToRun = null;

      if (match) {
        cleanReply = reply.replace(commandRegex, '').trim();
        const cmdName = match[1].toLowerCase();
        const cmdArgsStr = match[2] ? match[2].trim() : '';
        const cmdArgs = cmdArgsStr ? cmdArgsStr.split(/\s+/) : [];
        commandToRun = { name: cmdName, args: cmdArgs };
      }

      // Store assistant reply in history (store clean reply to save context window tokens)
      msgs.push({ role: 'assistant', content: cleanReply });

      // Discord message limit: split if too long and send to chat
      if (cleanReply.length > 0) {
        if (cleanReply.length <= MAX_REPLY_LENGTH) {
          await message.reply(cleanReply);
        } else {
          const chunks = cleanReply.match(/.{1,1900}/gs) ?? [cleanReply];
          for (const chunk of chunks) {
            await message.channel.send(chunk);
          }
        }
      }

      // Execute command if found
      if (commandToRun) {
        const client = message.client;
        const cmd = client.commands.get(commandToRun.name);
        if (cmd) {
          try {
            // Find target member/user dynamically from the arguments to patch the mentions
            let foundMember = null;
            let foundUser = null;

            for (const arg of commandToRun.args) {
              // 1. Resolve by mention syntax or ID
              const idMatch = arg.match(/\d{17,19}/);
              if (idMatch) {
                const userId = idMatch[0];
                foundMember = await message.guild.members.fetch(userId).catch(() => null);
                if (foundMember) {
                  foundUser = foundMember.user;
                  break;
                }
              }
            }

            if (!foundMember) {
              // 2. Resolve by nickname/username string matching
              for (const arg of commandToRun.args) {
                if (arg.length > 2 && !arg.startsWith('$')) {
                  const cleanArg = arg.replace(/[<@!>]/g, '');
                  const member = message.guild.members.cache.find(m => 
                    m.user.username.toLowerCase() === cleanArg.toLowerCase() ||
                    (m.nickname && m.nickname.toLowerCase() === cleanArg.toLowerCase())
                  );
                  if (member) {
                    foundMember = member;
                    foundUser = member.user;
                    break;
                  }
                }
              }
            }

            // Patch message mentions if a user was resolved to make sure commands run correctly
            if (foundMember) {
              // Backup original collection .first() functions
              const originalMembersFirst = message.mentions.members.first;
              const originalUsersFirst = message.mentions.users.first;

              // Override for command context
              message.mentions.members.first = () => foundMember;
              message.mentions.users.first = () => foundUser;

              await cmd.execute(message, commandToRun.args, client);

              // Restore (optional)
              message.mentions.members.first = originalMembersFirst;
              message.mentions.users.first = originalUsersFirst;
            } else {
              // If no explicit user was parsed from args, run with original message mentions
              await cmd.execute(message, commandToRun.args, client);
            }
          } catch (err) {
            console.error(`[chat:exec:${commandToRun.name}]`, err);
            await message.channel.send(`❌ Ой, у меня не получилось запустить команду **${commandToRun.name}**... (｡>﹏<｡) OwO`);
          }
        } else {
          await message.channel.send(`❌ Извини, но я не умею выполнять команду **${commandToRun.name}**... (｡>﹏<｡) OwO`);
        }
      }

    } catch (err) {
      console.error('[chat] Groq API error:', err.message ?? err);
      await message.reply('❌ Что-то пошло не так с AI-ответом. Попробуй позже.');
    }
  },
};
