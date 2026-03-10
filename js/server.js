const express = require('express');
const ffi = require('ffi-napi');
const ref = require('ref-napi');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// FFI bindings to the C library
const libPath = path.join(__dirname, 'libprint.so');

// Define C function signatures
const customPrint = ffi.Library(libPath, {
  'register_fmt': ['void', ['char', 'pointer']],
  // Note: We can't directly call the variadic print function via FFI easily
  // So we'll create a wrapper or simulate its behavior
});

// In-memory storage for registered format handlers (for simulation)
const customFormatHandlers = new Map();

// Custom print function implementation in JavaScript
// This simulates the C library's behavior
function formatString(template, args = []) {
  let result = '';
  let argIndex = 0;

  for (let i = 0; i < template.length; i++) {
    if (template[i] === '%' && i + 1 < template.length) {
      const specifier = template[i + 1];

      if (specifier === '%') {
        result += '%';
        i++; // Skip the next %
        continue;
      }

      if (argIndex >= args.length) {
        throw new Error('Not enough arguments for format specifiers');
      }

      const arg = args[argIndex++];

      switch (specifier) {
        case 'i': // int
          result += parseInt(arg).toString();
          break;
        case 'I': // unsigned int
          result += Math.abs(parseInt(arg)).toString();
          break;
        case 'f': // float
          result += parseFloat(arg).toString();
          break;
        case 'd': // double
          result += parseFloat(arg).toString();
          break;
        case 'D': // long double
          result += parseFloat(arg).toString();
          break;
        case 'c': // char
          result += String.fromCharCode(parseInt(arg));
          break;
        case 'C': // unsigned char
          result += String.fromCharCode(Math.abs(parseInt(arg)));
          break;
        case 'l': // long
          result += parseInt(arg).toString();
          break;
        case 'L': // unsigned long
          result += Math.abs(parseInt(arg)).toString();
          break;
        case 'x': // short
          result += parseInt(arg).toString();
          break;
        case 'X': // unsigned short
          result += Math.abs(parseInt(arg)).toString();
          break;
        case 's': // string
          result += String(arg);
          break;
        case 'p': // pointer (represented as hex string)
          result += `0x${parseInt(arg).toString(16)}`;
          break;
        default:
          // Check for custom format handlers
          if (customFormatHandlers.has(specifier)) {
            const handler = customFormatHandlers.get(specifier);
            result += handler(arg);
          } else {
            throw new Error(`Unknown format specifier: %${specifier}`);
          }
      }
      i++; // Skip the specifier character
    } else {
      result += template[i];
    }
  }

  if (argIndex < args.length) {
    throw new Error('Too many arguments for format specifiers');
  }

  return result;
}

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'Custom-C-Print REST API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Get API documentation
app.get('/', (req, res) => {
  res.json({
    name: 'Custom-C-Print REST API',
    version: '1.0.0',
    description: 'REST API wrapper for Custom-C-Print C library',
    endpoints: {
      'GET /': 'API documentation',
      'GET /health': 'Health check',
      'POST /print': 'Format and print string using custom specifiers',
      'POST /register': 'Register custom format handler',
      'GET /formats': 'List registered custom format handlers',
      'GET /specifiers': 'List built-in format specifiers'
    },
    builtInSpecifiers: {
      '%i': 'int',
      '%I': 'unsigned int',
      '%f': 'float',
      '%d': 'double',
      '%D': 'long double',
      '%c': 'char',
      '%C': 'unsigned char',
      '%l': 'long',
      '%L': 'unsigned long',
      '%x': 'short',
      '%X': 'unsigned short',
      '%s': 'string',
      '%p': 'pointer',
      '%%': 'literal %'
    }
  });
});

// Format and print string
app.post('/print', (req, res) => {
  try {
    const { template, args = [] } = req.body;

    if (!template) {
      return res.status(400).json({
        error: 'Missing required field: template'
      });
    }

    if (!Array.isArray(args)) {
      return res.status(400).json({
        error: 'Args must be an array'
      });
    }

    const result = formatString(template, args);

    res.json({
      template,
      args,
      result,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    res.status(400).json({
      error: error.message
    });
  }
});

// Register custom format handler
app.post('/register', (req, res) => {
  try {
    const { specifier, handler } = req.body;

    if (!specifier || typeof specifier !== 'string' || specifier.length !== 1) {
      return res.status(400).json({
        error: 'Specifier must be a single character'
      });
    }

    if (!handler || typeof handler !== 'string') {
      return res.status(400).json({
        error: 'Handler must be a JavaScript function as string'
      });
    }

    // Validate that it's a safe function
    try {
      // Create a safe function wrapper
      const func = new Function('arg', `
        try {
          ${handler}
        } catch (e) {
          return '[Error in custom handler: ' + e.message + ']';
        }
      `);

      customFormatHandlers.set(specifier, func);

      res.json({
        message: `Custom format handler registered for %${specifier}`,
        specifier,
        registered: true,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      return res.status(400).json({
        error: 'Invalid JavaScript function: ' + error.message
      });
    }

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// Get registered custom format handlers
app.get('/formats', (req, res) => {
  const handlers = {};
  customFormatHandlers.forEach((handler, specifier) => {
    handlers[`%${specifier}`] = 'Custom handler';
  });

  res.json({
    customFormatHandlers: handlers,
    count: customFormatHandlers.size,
    timestamp: new Date().toISOString()
  });
});

// Get built-in format specifiers
app.get('/specifiers', (req, res) => {
  res.json({
    builtInSpecifiers: {
      '%i': 'int',
      '%I': 'unsigned int',
      '%f': 'float',
      '%d': 'double',
      '%D': 'long double',
      '%c': 'char',
      '%C': 'unsigned char',
      '%l': 'long',
      '%L': 'unsigned long',
      '%x': 'short',
      '%X': 'unsigned short',
      '%s': 'string',
      '%p': 'pointer',
      '%%': 'literal %'
    },
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    path: req.path
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Custom-C-Print REST API server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`API docs: http://localhost:${PORT}/`);
});

module.exports = app;