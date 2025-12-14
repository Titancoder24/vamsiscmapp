module.exports = {
  apps: [{
    name: 'upsc-backend',
    script: 'server.js',
    instances: 'max', // Use all CPU cores for maximum concurrency
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development',
      PORT: 5002
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 8080
    },
    // Logging configuration
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    
    // Memory and performance settings
    max_memory_restart: '1G', // Restart if memory exceeds 1GB
    node_args: '--max-old-space-size=2048', // Increase V8 heap size
    
    // Auto-restart settings
    autorestart: true,
    watch: false, // Disable in production
    max_restarts: 10,
    min_uptime: '10s',
    
    // Health monitoring
    health_check_grace_period: 3000,
    health_check_fatal_exceptions: true,
    
    // Environment-specific settings
    env_file: '.env'
  }],

  // Deployment configuration
  deploy: {
    production: {
      user: 'ubuntu',
      host: ['your-server-ip'],
      ref: 'origin/main',
      repo: 'https://github.com/your-username/upsc-app.git',
      path: '/var/www/upsc-backend',
      'pre-deploy-local': '',
      'post-deploy': 'npm install && pm2 reload ecosystem.config.js --env production',
      'pre-setup': ''
    }
  }
};
