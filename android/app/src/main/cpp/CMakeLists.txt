cmake_minimum_required(VERSION 3.22.1)
project(nist_tinyasr)

add_library(tinyasr SHARED IMPORTED)
set_target_properties(tinyasr PROPERTIES
    IMPORTED_LOCATION ${CMAKE_CURRENT_SOURCE_DIR}/../jniLibs/${ANDROID_ABI}/libtinyasr.so)

add_library(nist_tinyasr SHARED tinyasr_jni.cpp)
target_link_libraries(nist_tinyasr tinyasr log)
