import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../state/DataContext';
import VirtualizedItemList from '../components/VirtualizedItemList';

function Items() {
  const { items, fetchItems, pagination, loading } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const abortControllerRef = useRef(null);
  const searchTimeoutRef = useRef(null);

  const loadItems = useCallback((query = '', page = 0) => {
    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Create new AbortController
    abortControllerRef.current = new AbortController();
    
    const params = {
      limit: 10,
      offset: page * 10
    };
    
    if (query.trim()) {
      params.q = query.trim();
    }
    
    fetchItems(abortControllerRef.current.signal, params);
  }, [fetchItems]);

  // Debounced search
  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    setCurrentPage(0);
    
    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    // Debounce search by 300ms
    searchTimeoutRef.current = setTimeout(() => {
      loadItems(query, 0);
    }, 300);
  }, [loadItems]);

  const handlePageChange = useCallback((newPage) => {
    setCurrentPage(newPage);
    loadItems(searchQuery, newPage);
  }, [loadItems, searchQuery]);

  useEffect(() => {
    loadItems();
    
    return () => {
      // Cleanup
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [loadItems]);

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Items</h1>
      
      {/* Search Input */}
      <div style={{ marginBottom: '20px' }}>
        <input
          type="text"
          placeholder="Search items by name or category..."
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          style={{
            width: '100%',
            padding: '12px',
            fontSize: '16px',
            border: '2px solid #ddd',
            borderRadius: '8px',
            outline: 'none'
          }}
        />
      </div>

      {/* Loading State */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <p>Loading...</p>
        </div>
      )}

      {/* Items List */}
      {!loading && items.length === 0 && (
        <p style={{ textAlign: 'center', color: '#666' }}>No items found.</p>
      )}
      
      {!loading && items.length > 0 && (
        <>
          <div style={{ marginBottom: '20px' }}>
            {pagination && (
              <p style={{ color: '#666', fontSize: '14px' }}>
                Showing {pagination.offset + 1}-{Math.min(pagination.offset + pagination.limit, pagination.total)} of {pagination.total} items
              </p>
            )}
          </div>
          
          {/* Use virtualization for better performance with large lists */}
           {items.length > 20 ? (
             <VirtualizedItemList items={items} height={500} />
           ) : (
             <ul style={{ listStyle: 'none', padding: 0 }}>
               {items.map(item => (
                 <li key={item.id} style={{
                   padding: '15px',
                   margin: '10px 0',
                   border: '1px solid #eee',
                   borderRadius: '8px',
                   backgroundColor: '#f9f9f9'
                 }}>
                   <Link 
                     to={`/items/${item.id}`}
                     style={{
                       textDecoration: 'none',
                       color: '#007bff',
                       fontWeight: 'bold',
                       fontSize: '18px'
                     }}
                   >
                     {item.name}
                   </Link>
                   <div style={{ marginTop: '5px', color: '#666' }}>
                     <span style={{ marginRight: '15px' }}>Category: {item.category}</span>
                     <span style={{ fontWeight: 'bold', color: '#28a745' }}>${item.price}</span>
                   </div>
                 </li>
               ))}
             </ul>
           )}

          {/* Pagination Controls */}
          {pagination && pagination.total > pagination.limit && (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center',
              gap: '10px',
              marginTop: '30px'
            }}>
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 0}
                style={{
                  padding: '8px 16px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  backgroundColor: currentPage === 0 ? '#f5f5f5' : '#fff',
                  cursor: currentPage === 0 ? 'not-allowed' : 'pointer'
                }}
              >
                Previous
              </button>
              
              <span style={{ margin: '0 15px', color: '#666' }}>
                Page {currentPage + 1} of {Math.ceil(pagination.total / pagination.limit)}
              </span>
              
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={!pagination.hasMore}
                style={{
                  padding: '8px 16px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  backgroundColor: !pagination.hasMore ? '#f5f5f5' : '#fff',
                  cursor: !pagination.hasMore ? 'not-allowed' : 'pointer'
                }}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Items;