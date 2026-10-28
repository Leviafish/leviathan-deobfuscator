module.exports = {
  apps: [
    {
      name: 'omni-bot',
      script: 'bot/index.js',
      cwd: __dirname + '/..',
      max_restarts: 20,
      restart_delay: 5000,
      autorestart: true,
      max_memory_restart: '900M',
      time: true,
    },
    {
      name: 'omni-web',
      script: 'web/server.js',
      cwd: __dirname + '/..',
      max_restarts: 20,
      restart_delay: 5000,
      autorestart: true,
      max_memory_restart: '900M',
      time: true,
    },
  ],
};
