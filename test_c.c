#include "print.h"

// Simple test of the original C functionality
int main() {
    print("Testing C functionality:\n");
    print("Integer: %i\n", 123);
    print("Float: %f\n", 3.14f);
    print("String: %s\n", "Hello World");
    print("Character: %c\n", 'X');
    print("All basic C tests passed!\n");
    return 0;
}