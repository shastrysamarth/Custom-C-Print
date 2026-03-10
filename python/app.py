#!/usr/bin/env python3
"""
Flask REST API wrapper for Custom-C-Print library.

This module provides HTTP endpoints to access the Custom-C-Print C library
functionality using Python ctypes bindings.
"""

import os
import sys
import ctypes
from ctypes import c_char_p, c_void_p, c_char, c_int, c_double, POINTER, CFUNCTYPE
from flask import Flask, request, jsonify
import subprocess
import tempfile
import json

app = Flask(__name__)

# Load the shared library
lib_path = os.path.join(os.path.dirname(__file__), 'libprint.so')
try:
    lib = ctypes.CDLL(lib_path)
except OSError as e:
    print(f"Error loading shared library: {e}")
    sys.exit(1)

# Since variadic functions are complex with ctypes, we'll use a subprocess approach
# for calling the C library with proper argument handling

def call_c_print(format_str, args):
    """
    Call the C print function using a subprocess approach.
    This is safer than trying to handle variadic functions with ctypes.
    """
    # Create a temporary C file that will call our library
    c_code = f'''
#include <stdio.h>
#include "print.h"

int main() {{
    // For simplicity, we'll handle a few common cases
    // In a production system, you'd want more sophisticated argument parsing
'''

    # Generate the print call based on arguments
    if len(args) == 0:
        c_code += f'    print("{format_str}");\n'
    elif len(args) == 1:
        arg = args[0]
        if isinstance(arg, str):
            c_code += f'    print("{format_str}", "{arg}");\n'
        elif isinstance(arg, int):
            c_code += f'    print("{format_str}", {arg});\n'
        elif isinstance(arg, float):
            c_code += f'    print("{format_str}", {arg});\n'
    else:
        # For multiple args, we'll create a more complex approach
        arg_list = []
        for arg in args:
            if isinstance(arg, str):
                arg_list.append(f'"{arg}"')
            else:
                arg_list.append(str(arg))
        c_code += f'    print("{format_str}", {", ".join(arg_list)});\n'

    c_code += '''    return 0;
}'''

    try:
        # Write temporary C file
        with tempfile.NamedTemporaryFile(mode='w', suffix='.c', delete=False) as temp_c:
            temp_c.write(c_code)
            temp_c_name = temp_c.name

        # Compile and run
        exe_name = temp_c_name.replace('.c', '')
        compile_result = subprocess.run([
            'gcc', '-o', exe_name, temp_c_name,
            '/workspace/repo/print.c', '-I/workspace/repo'
        ], capture_output=True, text=True)

        if compile_result.returncode != 0:
            return None, f"Compilation error: {compile_result.stderr}"

        # Run the executable
        run_result = subprocess.run([exe_name], capture_output=True, text=True)

        # Clean up
        os.unlink(temp_c_name)
        if os.path.exists(exe_name):
            os.unlink(exe_name)

        if run_result.returncode == 0:
            return run_result.stdout, None
        else:
            return None, f"Runtime error: {run_result.stderr}"

    except Exception as e:
        return None, f"Error: {str(e)}"

# Dictionary to store registered custom formatters
custom_formatters = {}

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    return jsonify({
        'status': 'healthy',
        'service': 'Custom-C-Print REST API',
        'version': '1.0.0'
    })

@app.route('/api/print', methods=['POST'])
def print_format():
    """
    Print formatted string using Custom-C-Print library.

    Expected JSON payload:
    {
        "format": "Hello %s, you are %i years old",
        "args": ["John", 25]
    }
    """
    try:
        data = request.get_json(force=True)
    except Exception:
        return jsonify({'error': 'Invalid JSON payload'}), 400

    try:
        if not data:
            return jsonify({'error': 'JSON payload required'}), 400

        fmt = data.get('format', '')
        args = data.get('args', [])

        if not isinstance(fmt, str):
            return jsonify({'error': 'format must be a string'}), 400

        if not isinstance(args, list):
            return jsonify({'error': 'args must be a list'}), 400

        # Validate arguments are of supported types
        for i, arg in enumerate(args):
            if not isinstance(arg, (str, int, float)):
                return jsonify({
                    'error': f'Argument {i} must be string, int, or float, got {type(arg).__name__}'
                }), 400

        # Call the C print function
        output, error = call_c_print(fmt, args)

        if error:
            return jsonify({'error': error}), 500

        return jsonify({
            'success': True,
            'output': output,
            'format': fmt,
            'args': args
        })

    except Exception as e:
        return jsonify({'error': f'Internal server error: {str(e)}'}), 500

@app.route('/api/supported-formats', methods=['GET'])
def supported_formats():
    """Get list of supported format specifiers."""
    formats = {
        'base_formats': {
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
            '%p': 'pointer'
        },
        'custom_formats': list(custom_formatters.keys())
    }

    return jsonify(formats)

@app.route('/api/register-format', methods=['POST'])
def register_format():
    """
    Register a custom format specifier.

    Expected JSON payload:
    {
        "specifier": "v",
        "description": "vector format"
    }

    Note: This is a simplified version. In a full implementation,
    you would need to handle the function pointer registration.
    """
    try:
        data = request.get_json(force=True)
    except Exception:
        return jsonify({'error': 'Invalid JSON payload'}), 400

    try:
        if not data:
            return jsonify({'error': 'JSON payload required'}), 400

        specifier = data.get('specifier', '')
        description = data.get('description', '')

        if not specifier or len(specifier) != 1:
            return jsonify({'error': 'specifier must be a single character'}), 400

        # For now, just track custom formatters without actual registration
        # Full implementation would require complex ctypes function pointer handling
        custom_formatters[f'%{specifier}'] = description

        return jsonify({
            'success': True,
            'specifier': f'%{specifier}',
            'description': description,
            'note': 'Custom format tracked but not actively registered with C library'
        })

    except Exception as e:
        return jsonify({'error': f'Internal server error: {str(e)}'}), 500

@app.route('/api/examples', methods=['GET'])
def get_examples():
    """Get example usage of the API."""
    examples = {
        'basic_string': {
            'endpoint': '/api/print',
            'method': 'POST',
            'payload': {
                'format': 'Hello %s!',
                'args': ['World']
            }
        },
        'multiple_args': {
            'endpoint': '/api/print',
            'method': 'POST',
            'payload': {
                'format': '%s is %i years old and has %d in the bank',
                'args': ['Alice', 30, 1500.75]
            }
        },
        'integer_formats': {
            'endpoint': '/api/print',
            'method': 'POST',
            'payload': {
                'format': 'Signed: %i, Unsigned: %I, Long: %l',
                'args': [42, 42, 42]
            }
        }
    }

    return jsonify(examples)

@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    print("Starting Custom-C-Print REST API server...")
    print(f"Library loaded from: {lib_path}")
    app.run(debug=True, host='0.0.0.0', port=5000)