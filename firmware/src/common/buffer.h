#pragma once

#include <Arduino.h>

#include "sensors.h"

// Lecturas pendientes mientras no hay conexión con el broker.
// Se reenvían con su hora original al reconectar (el servidor ignora duplicados).
struct Pending {
  time_t ts;
  Measurement m;
};

template <size_t N>
class PendingQueue {
 public:
  void push(const Pending &item) {
    items_[(start_ + count_) % N] = item;
    if (count_ < N) {
      count_++;
    } else {
      start_ = (start_ + 1) % N;  // lleno: se descarta la más vieja
    }
  }
  bool empty() const { return count_ == 0; }
  size_t size() const { return count_; }
  const Pending &front() const { return items_[start_]; }
  void pop() {
    start_ = (start_ + 1) % N;
    count_--;
  }

 private:
  Pending items_[N];
  size_t start_ = 0;
  size_t count_ = 0;
};
