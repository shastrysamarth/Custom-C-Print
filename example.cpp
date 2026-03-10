#include "print.h"
#include <iostream>
#include <cmath>

// Example of a custom struct to demonstrate
// using the library's custom format specifiers from C++
struct Point {
    double x, y;
};

// Custom formatter function for Point struct
// Must use C linkage since the library is written in C
extern "C" {
    char* point_repr(void* arg) {
        Point* point = static_cast<Point*>(arg);
        char* result = nullptr;
        asprintf(&result, "Point(%.2f, %.2f)", point->x, point->y);
        return result;
    }
}

int main() {
    std::cout << "=== Custom C Print Library - C++ Example ===\n\n";

    // Test basic printing with built-in specifiers
    print("Basic types from C++:\n");
    print("  Integer: %i\n", 42);
    print("  Float: %f\n", 3.14159f);
    print("  Double: %d\n", 2.718281828);
    print("  Character: %c\n", 'A');
    print("  String: %s\n", "Hello from C++!");
    print("  Pointer: %p\n", &main);

    // Test custom struct printing
    print("\nCustom struct printing:\n");

    // Register our custom formatter for Point structs
    register_fmt('P', point_repr);

    Point origin = {0.0, 0.0};
    Point point1 = {3.5, -2.1};
    Point point2 = {-1.0, 4.7};

    print("  Origin: %P\n", &origin);
    print("  Point 1: %P\n", &point1);
    print("  Point 2: %P\n", &point2);

    // Mix C++ and the custom print function
    std::cout << "\nUsing both std::cout and custom print:\n";
    std::cout << "  C++: ";
    print("Distance from origin to point1: %f units\n",
          sqrt(point1.x * point1.x + point1.y * point1.y));

    print("\nAll tests completed successfully!\n");
    return 0;
}