# Solution.md

## Backend Improvements

### Non-Blocking File I/O
The original code used synchronous file reads/writes, which blocks the server.  

Revised Code: Switched to `async/await` with `fs.promises` and made all route handlers async.  

Benefits: Server can handle multiple requests at once and errors are caught properly.

### Stats Caching
Stats were recalculated on every request, which is wasteful. 

Revised Code: Added in-memory caching with a file watcher to refresh when data changes.  

Benefits: Faster responses for repeated requests, data stays fresh.

### Pagination & Search
API returned all items at once with no filtering.  

Revised Code: Added server-side pagination (`limit`/`offset`) and search on `name` and `category`. 

Benefits: Handles large datasets efficiently and supports front-end pagination controls.

### Unit Tests
Created backend/src/routes/__tests__/items.test.js

Added Jest tests for normal flows, edge cases, validation, file errors, search, and pagination.  

Benefits: Makes the API reliable and reduces chances of regressions.

## Frontend Improvements

### Memory Leak Fix
Fetches could leak memory if the component unmounted mid-request.  

Revised Code: Used `AbortController` to cancel in-flight requests.  

Benefits: Prevents memory leaks and console errors.

### Pagination & Search UI
Frontend had no way to filter or navigate large lists.  

Revised Code: Search input with debounce, pagination buttons, loading indicators, and empty states.  

Benefits: Users can browse and search efficiently; API isn’t overloaded.

### Virtualized Lists
Large lists caused laggy scrolling.  

Revised Code: Integrated `react-window` for virtualized rendering on lists over 20 items.  

Benefits: Smooth scrolling and good performance for big datasets.

### UI/UX Enhancements
Revised Code: Modern layout, skeleton loading, responsive typography, and accessible form controls.  

Benefits: Cleaner look, faster performance, better accessibility.

---

## Technical Decisions & Performance

For the backend, I went with in-memory caching for simplicity, using file watching to keep stats fresh. Async/await replaced blocking I/O, which significantly improves response times. Pagination uses offset-based logic—lightweight for this dataset, but easy to scale if needed. Search is a simple substring match, which keeps things fast, though it could be upgraded to fuzzy or full-text search in the future.  

On the frontend, virtualized lists only kick in for larger datasets, which balances performance and simplicity. Debounced search prevents unnecessary API calls, keeping the UI responsive even with thousands of items. Throughout the app, proper HTTP codes and error handling ensure reliability and a smooth user experience.

---

## Recommendations

- Move from JSON to a real database (Postgres, MongoDB)  
- Add authentication/authorization  
- Stronger input validation and schema checks  
- Monitoring, logging, and health checks  
- Integration and E2E tests  
- Further accessibility enhancements and optimized search  


