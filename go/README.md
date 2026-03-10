# Custom-C-Print REST API (Go)

A Go REST API wrapper for the Custom-C-Print C library using cgo bindings. This API provides HTTP endpoints to interact with the custom printf implementation.

## Features

- **HTTP REST API** using Go's net/http and Gorilla Mux
- **cgo bindings** to the Custom-C-Print C library
- **Format specifier support** for all built-in types
- **JSON request/response** format
- **Health checks** and API documentation

## Quick Start

### Prerequisites

- Go 1.21 or later
- GCC compiler (for cgo)
- Custom-C-Print C library (print.h and print.c in parent directory)

### Installation

```bash
cd go
go mod tidy
go build -o custom-c-print-api
./custom-c-print-api
```

The API server will start on port 8080.

## API Endpoints

### Health Check
```
GET /health
```

Returns the API status and version information.

**Response:**
```json
{
  "status": "healthy",
  "service": "custom-c-print-api",
  "version": "1.0.0"
}
```

### Format Specifiers
```
GET /specifiers
```

Lists all available format specifiers supported by the Custom-C-Print library.

**Response:**
```json
{
  "specifiers": {
    "i": "int",
    "I": "unsigned int",
    "f": "float",
    "d": "double",
    "D": "long double",
    "c": "char",
    "C": "unsigned char",
    "l": "long",
    "L": "unsigned long",
    "x": "short",
    "X": "unsigned short",
    "s": "string",
    "p": "pointer"
  }
}
```

### Simple Print
```
POST /print/simple
```

Print a single value with a format string.

**Request:**
```json
{
  "format": "%s is %i years old",
  "value": "Alice",
  "type": "string"
}
```

**Response:**
```json
{
  "output": "Alice is  years old"
}
```

**Types supported:** `string`, `int`, `float`

### Advanced Print
```
POST /print
```

Print with multiple arguments (currently supports single argument).

**Request:**
```json
{
  "format": "Hello %s!",
  "args": [
    {
      "type": "string",
      "value": "World"
    }
  ]
}
```

**Response:**
```json
{
  "output": "Hello World!"
}
```

## Usage Examples

### Using curl

**Health check:**
```bash
curl http://localhost:8080/health
```

**List format specifiers:**
```bash
curl http://localhost:8080/specifiers
```

**Print a string:**
```bash
curl -X POST http://localhost:8080/print/simple \
  -H "Content-Type: application/json" \
  -d '{"format": "Hello %s!", "value": "World", "type": "string"}'
```

**Print an integer:**
```bash
curl -X POST http://localhost:8080/print/simple \
  -H "Content-Type: application/json" \
  -d '{"format": "The answer is %i", "value": 42, "type": "int"}'
```

**Print a float:**
```bash
curl -X POST http://localhost:8080/print/simple \
  -H "Content-Type: application/json" \
  -d '{"format": "Pi is approximately %f", "value": 3.14159, "type": "float"}'
```

### Using JavaScript/Fetch

```javascript
// Health check
const healthResponse = await fetch('http://localhost:8080/health');
const health = await healthResponse.json();
console.log(health);

// Print a formatted string
const printResponse = await fetch('http://localhost:8080/print/simple', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    format: 'User %s has %i points',
    value: 'Alice',
    type: 'string'
  })
});
const result = await printResponse.json();
console.log(result.output);
```

### Using Python requests

```python
import requests
import json

# Health check
health = requests.get('http://localhost:8080/health')
print(health.json())

# Print formatted string
data = {
    "format": "Temperature: %f°C",
    "value": 23.5,
    "type": "float"
}

response = requests.post('http://localhost:8080/print/simple',
                        json=data)
result = response.json()
print(result['output'])
```

## Custom Format Specifiers

The Custom-C-Print library uses single-character format specifiers that differ from standard printf:

| Specifier | Type | Standard printf equivalent |
|-----------|------|---------------------------|
| `%i` | int | `%d` |
| `%I` | unsigned int | `%u` |
| `%f` | float | `%f` |
| `%d` | double | `%lf` |
| `%D` | long double | `%Lf` |
| `%c` | char | `%c` |
| `%C` | unsigned char | `%c` |
| `%l` | long | `%ld` |
| `%L` | unsigned long | `%lu` |
| `%x` | short | `%hd` |
| `%X` | unsigned short | `%hu` |
| `%s` | string | `%s` |
| `%p` | pointer | `%p` |

## Error Handling

The API returns appropriate HTTP status codes and error messages:

- `200 OK` - Successful operation
- `400 Bad Request` - Invalid JSON or missing required fields
- `500 Internal Server Error` - Processing errors

Error responses include an `error` field:

```json
{
  "error": "Format is required"
}
```

## Development

### Building
```bash
go build -o custom-c-print-api
```

### Running
```bash
./custom-c-print-api
```

### Testing
```bash
# Test health endpoint
curl http://localhost:8080/health

# Test simple print
curl -X POST http://localhost:8080/print/simple \
  -H "Content-Type: application/json" \
  -d '{"format": "Test %i", "value": 123, "type": "int"}'
```

## Limitations

- Multiple arguments in a single format string are not fully supported yet
- Custom struct registration via REST API is not implemented (would require more complex C function pointer handling)
- Output is limited to 1024 characters per format operation
- No authentication or rate limiting (suitable for development/internal use)

## Architecture

The Go application uses:
- **cgo** for C library integration
- **Gorilla Mux** for HTTP routing
- **net/http** standard library for the server
- **encoding/json** for JSON handling
- **Temporary files** to capture C library output

The C wrapper functions redirect stdout to temporary files to capture the print output and return it as strings to Go.