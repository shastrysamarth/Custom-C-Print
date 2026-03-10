# Custom-C-Print JavaScript REST API

A Node.js REST API wrapper for the Custom-C-Print C library, providing HTTP endpoints to access custom printing functionality with format specifiers and custom format handlers.

## Features

- RESTful API interface for Custom-C-Print functionality
- Support for all built-in format specifiers
- Custom format handler registration
- Express.js server with security middleware
- FFI bindings to the C library
- JSON API responses
- Error handling and validation

## Installation

```bash
cd js/
npm install
```

## Usage

### Start the Server

```bash
npm start
```

The server will start on `http://localhost:3000` by default.

### Development Mode

```bash
npm run dev
```

Uses nodemon for automatic restart on file changes.

## API Endpoints

### GET /
Get API documentation and available endpoints.

### GET /health
Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "service": "Custom-C-Print REST API",
  "version": "1.0.0",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### POST /print
Format and print a string using custom specifiers.

**Request Body:**
```json
{
  "template": "Hello %s, you are %i years old!",
  "args": ["Alice", 25]
}
```

**Response:**
```json
{
  "template": "Hello %s, you are %i years old!",
  "args": ["Alice", 25],
  "result": "Hello Alice, you are 25 years old!",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### POST /register
Register a custom format handler.

**Request Body:**
```json
{
  "specifier": "v",
  "handler": "return '[' + JSON.parse(arg).join(' ') + ']'"
}
```

**Response:**
```json
{
  "message": "Custom format handler registered for %v",
  "specifier": "v",
  "registered": true,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### GET /formats
Get all registered custom format handlers.

### GET /specifiers
Get all built-in format specifiers.

## Format Specifiers

### Built-in Specifiers

| Specifier | Type | Description |
|-----------|------|-------------|
| `%i` | int | Signed integer |
| `%I` | unsigned int | Unsigned integer |
| `%f` | float | Floating point |
| `%d` | double | Double precision float |
| `%D` | long double | Extended precision float |
| `%c` | char | Character |
| `%C` | unsigned char | Unsigned character |
| `%l` | long | Long integer |
| `%L` | unsigned long | Unsigned long integer |
| `%x` | short | Short integer |
| `%X` | unsigned short | Unsigned short integer |
| `%s` | string | String |
| `%p` | pointer | Pointer (hex representation) |
| `%%` | literal | Literal % character |

## Examples

### Basic Formatting

```bash
curl -X POST http://localhost:3000/print \
  -H "Content-Type: application/json" \
  -d '{
    "template": "Name: %s, Age: %i, Height: %f",
    "args": ["John", 30, 5.9]
  }'
```

### Custom Format Handler

```bash
# Register a custom vector formatter
curl -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{
    "specifier": "v",
    "handler": "return JSON.parse(arg).map(x => x.toString()).join(\", \")"
  }'

# Use the custom formatter
curl -X POST http://localhost:3000/print \
  -H "Content-Type: application/json" \
  -d '{
    "template": "Vector: [%v]",
    "args": ["[1, 2, 3, 4, 5]"]
  }'
```

## Error Handling

The API returns appropriate HTTP status codes and error messages:

- `400 Bad Request` - Invalid input or format errors
- `404 Not Found` - Endpoint not found
- `500 Internal Server Error` - Server errors

## Security

The API includes security middleware:
- Helmet.js for security headers
- CORS support
- Input validation
- Safe custom handler execution

## Testing

```bash
npm test
```

## Environment Variables

- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (development/production)

## Architecture

The API consists of:

1. **Express.js Server** - HTTP server and routing
2. **FFI Bindings** - Interface to the C library via `ffi-napi`
3. **Format Engine** - JavaScript implementation of format string processing
4. **Custom Handlers** - Dynamic JavaScript function execution for custom specifiers

## Development

### Project Structure

```
js/
├── package.json          # Dependencies and scripts
├── server.js            # Main server file
├── libprint.so         # Compiled C library
└── README.md           # This file
```

### Adding New Features

1. Add new routes to `server.js`
2. Update this README with new endpoints
3. Add tests for new functionality
4. Update the API documentation response

## License

MIT License