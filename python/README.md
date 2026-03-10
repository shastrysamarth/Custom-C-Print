# Custom-C-Print Python REST API Wrapper

This is a Python Flask REST API wrapper for the Custom-C-Print C library. It provides HTTP endpoints to access the custom print functionality through a web interface.

## Features

- REST API endpoints for formatted printing
- Support for all Custom-C-Print format specifiers
- JSON-based request/response format
- Comprehensive error handling
- Test suite included

## Supported Format Specifiers

The API supports all the Custom-C-Print format specifiers:

- `%i` - int
- `%I` - unsigned int
- `%f` - float
- `%d` - double
- `%D` - long double
- `%c` - char
- `%C` - unsigned char
- `%l` - long
- `%L` - unsigned long
- `%x` - short
- `%X` - unsigned short
- `%s` - string
- `%p` - pointer

## Installation

1. Make sure you have Python 3.7+ installed
2. Install the required dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. The shared library (`libprint.so`) should be in the same directory as `app.py`

## Running the Server

```bash
python app.py
```

The server will start on `http://localhost:5000`

## API Endpoints

### Health Check
```
GET /api/health
```

Returns the health status of the API server.

### Print Formatted String
```
POST /api/print
```

Print a formatted string using the Custom-C-Print library.

**Request Body:**
```json
{
    "format": "Hello %s, you are %i years old",
    "args": ["Alice", 30]
}
```

**Response:**
```json
{
    "success": true,
    "output": "Hello Alice, you are 30 years old",
    "format": "Hello %s, you are %i years old",
    "args": ["Alice", 30]
}
```

### Get Supported Formats
```
GET /api/supported-formats
```

Returns a list of all supported format specifiers.

### Register Custom Format
```
POST /api/register-format
```

Register a custom format specifier (tracking only).

**Request Body:**
```json
{
    "specifier": "v",
    "description": "vector format"
}
```

### Get Examples
```
GET /api/examples
```

Returns example usage of the API endpoints.

## Usage Examples

### Basic String Formatting
```bash
curl -X POST http://localhost:5000/api/print \
  -H "Content-Type: application/json" \
  -d '{"format": "Hello %s!", "args": ["World"]}'
```

### Multiple Arguments
```bash
curl -X POST http://localhost:5000/api/print \
  -H "Content-Type: application/json" \
  -d '{"format": "%s has %i apples and %d dollars", "args": ["John", 5, 15.75]}'
```

### Integer Formats
```bash
curl -X POST http://localhost:5000/api/print \
  -H "Content-Type: application/json" \
  -d '{"format": "Signed: %i, Unsigned: %I", "args": [42, 42]}'
```

## Testing

Run the test suite:

```bash
pytest test_app.py -v
```

Or run specific tests:

```bash
python -m pytest test_app.py::test_simple_string_print -v
```

## Technical Implementation

The wrapper uses a subprocess approach to call the C library safely, as variadic functions are complex to handle with Python ctypes. This approach:

1. Generates temporary C code that calls the Custom-C-Print library
2. Compiles the code with gcc
3. Executes the compiled binary and captures output
4. Returns the result to the REST API client

## Error Handling

The API provides comprehensive error handling for:
- Invalid JSON payloads
- Missing required fields
- Invalid argument types
- C compilation/runtime errors
- Internal server errors

## Limitations

- Custom format registration is tracked but not actively integrated with the C library (this would require complex function pointer handling)
- Currently supports string, int, and float argument types
- Performance overhead due to subprocess approach

## Development

To extend the API:

1. Add new endpoints in `app.py`
2. Update the test suite in `test_app.py`
3. Run tests to ensure everything works
4. Update this README with new functionality

## License

This wrapper follows the same license as the Custom-C-Print library.