// Shim mínimo para compilar textfx.cpp en el ordenador (prueba de paridad con la web)
#pragma once
#include <string>
#include <cstdint>
#include <cstring>
#include <cstdlib>
#include <cmath>
#include <algorithm>
using std::min; using std::max;
#ifndef PI
#define PI 3.14159265358979323846
#endif
class String : public std::string { public: using std::string::string; String(const std::string& s):std::string(s){} String(){}
  const char* c_str() const { return std::string::c_str(); } size_t length() const { return size(); } };
