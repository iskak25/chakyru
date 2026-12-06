module.exports = {
  apps: [
    {
      name: "toi-video-worker",
      script: "npm",
      args: "run video:worker",
      cwd: __dirname + "/..",
      autorestart: true,
      max_memory_restart: "2G",
      restart_delay: 5000,
      env: { NODE_ENV: "production", VIDEO_CONCURRENCY: "2" },
    },
  ],
};
