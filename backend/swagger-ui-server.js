#!/usr/bin/env node

/**
 * Swagger UI Server for UPSC Admin Panel API Documentation
 * 
 * This script sets up a Swagger UI server to serve API documentation
 * for the UPSC Admin Panel, including the delete account endpoint.
 * 
 * Usage:
 *   node swagger-ui-server.js
 * 
 * The server will start on http://localhost:3001/docs
 */

const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.SWAGGER_PORT || 3001;

// Load the Swagger YAML file
const swaggerDocumentPath = path.join(__dirname, 'src/api/v1/docs/swagger.yaml');

if (!fs.existsSync(swaggerDocumentPath)) {
  console.error('❌ Swagger documentation file not found at:', swaggerDocumentPath);
  process.exit(1);
}

try {
  const swaggerDocument = YAML.load(swaggerDocumentPath);
  
  // Serve Swagger UI
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .info .title { color: #8B5CF6; }
      .swagger-ui .scheme-container { background: #f8f9fa; padding: 20px; border-radius: 8px; }
    `,
    customSiteTitle: "UPSC Admin Panel API Documentation",
    customfavIcon: "/favicon.ico",
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      docExpansion: 'list',
      filter: true,
      showExtensions: true,
      showCommonExtensions: true,
      tryItOutEnabled: true
    }
  }));

  // Root redirect to docs
  app.get('/', (req, res) => {
    res.redirect('/docs');
  });

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({
      status: 'healthy',
      service: 'Swagger UI Server',
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    });
  });

  // API info endpoint
  app.get('/api/info', (req, res) => {
    res.json({
      title: swaggerDocument.info.title,
      version: swaggerDocument.info.version,
      description: swaggerDocument.info.description,
      servers: swaggerDocument.servers,
      endpoints: {
        deleteAccount: {
          method: 'DELETE',
          path: '/users/account/delete',
          description: 'Delete own account with password verification'
        }
      }
    });
  });

  // Start server
  app.listen(PORT, () => {
    console.log('🚀 Swagger UI Server started successfully!');
    console.log('📚 API Documentation available at:');
    console.log(`   http://localhost:${PORT}/docs`);
    console.log('🔗 Direct links:');
    console.log(`   • Delete Account API: http://localhost:${PORT}/docs#/Users/deleteOwnAccount`);
    console.log(`   • Health Check: http://localhost:${PORT}/health`);
    console.log(`   • API Info: http://localhost:${PORT}/api/info`);
    console.log('');
    console.log('📖 Features:');
    console.log('   • Interactive API testing');
    console.log('   • Request/Response examples');
    console.log('   • Authentication support');
    console.log('   • Error code documentation');
    console.log('');
    console.log('🛑 Press Ctrl+C to stop the server');
  });

} catch (error) {
  console.error('❌ Error loading Swagger documentation:', error.message);
  process.exit(1);
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down Swagger UI server...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down Swagger UI server...');
  process.exit(0);
});
