#!/usr/bin/env node
/**
 * Local SMTP capture server for testing the contact forms end to end with `wrangler dev`.
 * Accepts AUTH PLAIN/LOGIN with any credentials, never relays mail, and writes each message
 * to .smtp-sink/<n>.eml plus a summary line on stdout. Development use only.
 *
 * Usage: node scripts/dev-smtp-sink.mjs [port=2525]
 * Then in .dev.vars: SMTP_HOST=127.0.0.1, SMTP_PORT=2525, SMTP_USER=dev, SMTP_PASSWORD=dev,
 * CONTACT_FROM_EMAIL=<the sender address you want to test>.
 */
import net from 'node:net';
import { mkdirSync, writeFileSync } from 'node:fs';

const port = Number(process.argv[2] || 2525);
const dir = '.smtp-sink';
mkdirSync(dir, { recursive: true });
let count = 0;

net
  .createServer((socket) => {
    let buffer = '';
    let inData = false;
    let data = [];
    let env = { from: '', to: [] };
    let authStep = null;
    const reply = (line) => socket.write(`${line}\r\n`);
    reply('220 localhost dev-smtp-sink ready');

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      let idx;
      while ((idx = buffer.indexOf('\r\n')) !== -1) {
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        if (inData) {
          if (line === '.') {
            inData = false;
            count += 1;
            const file = `${dir}/${String(count).padStart(3, '0')}.eml`;
            const raw = data.join('\r\n');
            writeFileSync(file, raw);
            const subject = (raw.match(/^Subject: (.*)$/im) || [])[1] || '';
            const replyTo = (raw.match(/^Reply-To: (.*)$/im) || [])[1] || '';
            console.log(JSON.stringify({ file, from: env.from, to: env.to, subject, replyTo }));
            data = [];
            env = { from: '', to: [] };
            reply('250 OK: queued');
          } else {
            data.push(line.startsWith('..') ? line.slice(1) : line);
          }
          continue;
        }
        if (authStep === 'login-user') {
          authStep = 'login-pass';
          reply('334 UGFzc3dvcmQ6');
          continue;
        }
        if (authStep === 'login-pass') {
          authStep = null;
          reply('235 Authentication successful');
          continue;
        }
        const cmd = line.toUpperCase();
        if (cmd.startsWith('EHLO') || cmd.startsWith('HELO')) {
          socket.write('250-localhost\r\n250-AUTH PLAIN LOGIN\r\n250 8BITMIME\r\n');
        } else if (cmd.startsWith('AUTH PLAIN')) {
          reply('235 Authentication successful');
        } else if (cmd.startsWith('AUTH LOGIN')) {
          authStep = 'login-user';
          reply('334 VXNlcm5hbWU6');
        } else if (cmd.startsWith('MAIL FROM:')) {
          env.from = line.slice(10).trim();
          reply('250 OK');
        } else if (cmd.startsWith('RCPT TO:')) {
          env.to.push(line.slice(8).trim());
          reply('250 OK');
        } else if (cmd === 'DATA') {
          inData = true;
          reply('354 End data with <CR><LF>.<CR><LF>');
        } else if (cmd === 'QUIT') {
          reply('221 Bye');
          socket.end();
        } else if (cmd === 'RSET' || cmd === 'NOOP') {
          reply('250 OK');
        } else {
          reply('502 Command not implemented');
        }
      }
    });
    socket.on('error', () => {});
  })
  .listen(port, '127.0.0.1', () => console.log(`dev-smtp-sink listening on 127.0.0.1:${port}`));
