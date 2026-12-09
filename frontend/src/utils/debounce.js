// CONCEPT: Closures
// debounce(fn, delay) returns a NEW function. That returned function "closes over"
// timerId: it keeps access to that variable after debounce() has finished running.
// Every call clears the previous timer, so fn only runs once the user STOPS calling
// it for `delay` ms (e.g. stops typing in the search box).
export function debounce(fn, delay = 300) {
  let timerId; // private: nothing outside this closure can read or change it

  return function debounced(...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delay);
  };
}
