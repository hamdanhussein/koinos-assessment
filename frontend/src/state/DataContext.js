import React, { createContext, useContext, useState, useCallback } from 'react';

const DataContext = createContext();

export function DataProvider({ children }) {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchItems = useCallback(async (signal = null, params = {}) => {
    setLoading(true);
    
    try {
      // Build query string
      const queryParams = new URLSearchParams();
      if (params.limit) queryParams.append('limit', params.limit);
      if (params.offset) queryParams.append('offset', params.offset);
      if (params.q) queryParams.append('q', params.q);
      
      const url = `http://localhost:3001/api/items${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
      
      const response = await fetch(url, {
        signal // Pass AbortController signal to prevent memory leaks
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Check if request was aborted before setting state
      if (signal && signal.aborted) {
        return;
      }
      
      // Handle both old and new API response formats
      if (data.items && data.pagination) {
        setItems(data.items);
        setPagination(data.pagination);
      } else {
        // Fallback for old format
        setItems(data);
        setPagination(null);
      }
    } catch (error) {
      // Don't log abort errors as they're expected
      if (error.name !== 'AbortError') {
        console.error('Failed to fetch items:', error);
        setItems([]);
        setPagination(null);
      }
    } finally {
      if (!signal || !signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  return (
    <DataContext.Provider value={{ items, fetchItems, pagination, loading }}>
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);