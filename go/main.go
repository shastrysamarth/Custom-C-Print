package main

/*
#cgo CFLAGS: -I..
#include "../print.h"
#include <stdlib.h>
#include <string.h>

// Wrapper functions to handle specific format specifiers from Go
char* print_int(const char* fmt, int value) {
    char* result = malloc(1024);
    if (!result) return NULL;

    // Use a buffer to capture the output instead of printing to stdout
    FILE* fp = tmpfile();
    if (!fp) {
        free(result);
        return NULL;
    }

    // Redirect stdout temporarily
    FILE* orig_stdout = stdout;
    stdout = fp;

    print(fmt, value);

    // Restore stdout
    stdout = orig_stdout;

    // Read the content from temporary file
    rewind(fp);
    size_t len = fread(result, 1, 1023, fp);
    result[len] = '\0';

    fclose(fp);
    return result;
}

char* print_string(const char* fmt, const char* value) {
    char* result = malloc(1024);
    if (!result) return NULL;

    FILE* fp = tmpfile();
    if (!fp) {
        free(result);
        return NULL;
    }

    FILE* orig_stdout = stdout;
    stdout = fp;

    print(fmt, value);

    stdout = orig_stdout;

    rewind(fp);
    size_t len = fread(result, 1, 1023, fp);
    result[len] = '\0';

    fclose(fp);
    return result;
}

char* print_float(const char* fmt, double value) {
    char* result = malloc(1024);
    if (!result) return NULL;

    FILE* fp = tmpfile();
    if (!fp) {
        free(result);
        return NULL;
    }

    FILE* orig_stdout = stdout;
    stdout = fp;

    print(fmt, value);

    stdout = orig_stdout;

    rewind(fp);
    size_t len = fread(result, 1, 1023, fp);
    result[len] = '\0';

    fclose(fp);
    return result;
}

// Simple wrapper that just returns formatted output as string
char* format_string(const char* fmt, const char* str_val, int int_val, double float_val, int val_type) {
    char* result = malloc(1024);
    if (!result) return NULL;

    FILE* fp = tmpfile();
    if (!fp) {
        free(result);
        return NULL;
    }

    FILE* orig_stdout = stdout;
    stdout = fp;

    // val_type: 0=string, 1=int, 2=float
    switch(val_type) {
        case 0:
            print(fmt, str_val);
            break;
        case 1:
            print(fmt, int_val);
            break;
        case 2:
            print(fmt, float_val);
            break;
        default:
            print(fmt);
    }

    stdout = orig_stdout;

    rewind(fp);
    size_t len = fread(result, 1, 1023, fp);
    result[len] = '\0';

    fclose(fp);
    return result;
}
*/
import "C"

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"strings"
	"unsafe"

	"github.com/gorilla/mux"
)

// PrintRequest represents a request to the print endpoint
type PrintRequest struct {
	Format string      `json:"format"`
	Args   []PrintArg  `json:"args"`
}

// PrintArg represents an argument for the print function
type PrintArg struct {
	Type  string      `json:"type"`  // "string", "int", "float"
	Value interface{} `json:"value"`
}

// PrintResponse represents the response from the print endpoint
type PrintResponse struct {
	Output string `json:"output"`
	Error  string `json:"error,omitempty"`
}

// HealthResponse represents a health check response
type HealthResponse struct {
	Status  string `json:"status"`
	Service string `json:"service"`
	Version string `json:"version"`
}

// FormatSpecifiersResponse lists available format specifiers
type FormatSpecifiersResponse struct {
	Specifiers map[string]string `json:"specifiers"`
}

func main() {
	r := mux.NewRouter()

	// Health check endpoint
	r.HandleFunc("/health", healthHandler).Methods("GET")

	// Print endpoint - main functionality
	r.HandleFunc("/print", printHandler).Methods("POST")

	// List available format specifiers
	r.HandleFunc("/specifiers", specifiersHandler).Methods("GET")

	// Simple print endpoint for quick testing
	r.HandleFunc("/print/simple", simplePrintHandler).Methods("POST")

	log.Println("Custom-C-Print REST API starting on :8080")
	log.Println("Available endpoints:")
	log.Println("  GET  /health        - Health check")
	log.Println("  GET  /specifiers    - List format specifiers")
	log.Println("  POST /print         - Print with format and args")
	log.Println("  POST /print/simple  - Simple print with single value")

	log.Fatal(http.ListenAndServe(":8080", r))
}

func healthHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	response := HealthResponse{
		Status:  "healthy",
		Service: "custom-c-print-api",
		Version: "1.0.0",
	}
	json.NewEncoder(w).Encode(response)
}

func specifiersHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	specifiers := map[string]string{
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
		"p": "pointer",
	}

	response := FormatSpecifiersResponse{Specifiers: specifiers}
	json.NewEncoder(w).Encode(response)
}

func simplePrintHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	var req struct {
		Format string      `json:"format"`
		Value  interface{} `json:"value"`
		Type   string      `json:"type"` // "string", "int", "float"
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}

	if req.Format == "" {
		http.Error(w, "Format is required", http.StatusBadRequest)
		return
	}

	// Convert format string to C string
	cFormat := C.CString(req.Format)
	defer C.free(unsafe.Pointer(cFormat))

	var result *C.char
	var valType C.int

	switch req.Type {
	case "string":
		strVal, ok := req.Value.(string)
		if !ok {
			http.Error(w, "Value must be a string for type 'string'", http.StatusBadRequest)
			return
		}
		cStrVal := C.CString(strVal)
		defer C.free(unsafe.Pointer(cStrVal))
		valType = 0
		result = C.format_string(cFormat, cStrVal, 0, 0.0, valType)

	case "int":
		var intVal int
		switch v := req.Value.(type) {
		case float64:
			intVal = int(v)
		case int:
			intVal = v
		case string:
			var err error
			intVal, err = strconv.Atoi(v)
			if err != nil {
				http.Error(w, "Invalid integer value", http.StatusBadRequest)
				return
			}
		default:
			http.Error(w, "Value must be an integer for type 'int'", http.StatusBadRequest)
			return
		}
		valType = 1
		result = C.format_string(cFormat, nil, C.int(intVal), 0.0, valType)

	case "float":
		var floatVal float64
		switch v := req.Value.(type) {
		case float64:
			floatVal = v
		case int:
			floatVal = float64(v)
		case string:
			var err error
			floatVal, err = strconv.ParseFloat(v, 64)
			if err != nil {
				http.Error(w, "Invalid float value", http.StatusBadRequest)
				return
			}
		default:
			http.Error(w, "Value must be a number for type 'float'", http.StatusBadRequest)
			return
		}
		valType = 2
		result = C.format_string(cFormat, nil, 0, C.double(floatVal), valType)

	default:
		http.Error(w, "Type must be 'string', 'int', or 'float'", http.StatusBadRequest)
		return
	}

	if result == nil {
		response := PrintResponse{Error: "Failed to format string"}
		json.NewEncoder(w).Encode(response)
		return
	}

	output := C.GoString(result)
	C.free(unsafe.Pointer(result))

	response := PrintResponse{Output: output}
	json.NewEncoder(w).Encode(response)
}

func printHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	var req PrintRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}

	if req.Format == "" {
		http.Error(w, "Format is required", http.StatusBadRequest)
		return
	}

	// For complex formatting with multiple arguments, we'll build the output string
	// by processing format specifiers one by one
	output, err := processFormat(req.Format, req.Args)
	if err != nil {
		response := PrintResponse{Error: err.Error()}
		json.NewEncoder(w).Encode(response)
		return
	}

	response := PrintResponse{Output: output}
	json.NewEncoder(w).Encode(response)
}

func processFormat(format string, args []PrintArg) (string, error) {
	if len(args) == 0 {
		// No arguments, just return the format string processed for any %% -> %
		return strings.ReplaceAll(format, "%%", "%"), nil
	}

	if len(args) == 1 {
		// Single argument case - use the simple formatter
		arg := args[0]

		cFormat := C.CString(format)
		defer C.free(unsafe.Pointer(cFormat))

		var result *C.char
		var valType C.int

		switch arg.Type {
		case "string":
			strVal, ok := arg.Value.(string)
			if !ok {
				return "", fmt.Errorf("argument type mismatch: expected string")
			}
			cStrVal := C.CString(strVal)
			defer C.free(unsafe.Pointer(cStrVal))
			valType = 0
			result = C.format_string(cFormat, cStrVal, 0, 0.0, valType)

		case "int":
			var intVal int
			switch v := arg.Value.(type) {
			case float64:
				intVal = int(v)
			case int:
				intVal = v
			case string:
				var err error
				intVal, err = strconv.Atoi(v)
				if err != nil {
					return "", fmt.Errorf("invalid integer value: %v", v)
				}
			default:
				return "", fmt.Errorf("argument type mismatch: expected int")
			}
			valType = 1
			result = C.format_string(cFormat, nil, C.int(intVal), 0.0, valType)

		case "float":
			var floatVal float64
			switch v := arg.Value.(type) {
			case float64:
				floatVal = v
			case int:
				floatVal = float64(v)
			case string:
				var err error
				floatVal, err = strconv.ParseFloat(v, 64)
				if err != nil {
					return "", fmt.Errorf("invalid float value: %v", v)
				}
			default:
				return "", fmt.Errorf("argument type mismatch: expected float")
			}
			valType = 2
			result = C.format_string(cFormat, nil, 0, C.double(floatVal), valType)

		default:
			return "", fmt.Errorf("unsupported argument type: %s", arg.Type)
		}

		if result == nil {
			return "", fmt.Errorf("failed to format string")
		}

		output := C.GoString(result)
		C.free(unsafe.Pointer(result))
		return output, nil
	}

	// Multiple arguments case - this is more complex and would require
	// more sophisticated parsing of the format string
	return "", fmt.Errorf("multiple arguments not yet supported - use single argument or multiple API calls")
}