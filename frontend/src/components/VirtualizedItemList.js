import React, { memo } from 'react';
import { FixedSizeList as List } from 'react-window';
import { Link } from 'react-router-dom';

const ItemRow = memo(({ index, style, data }) => {
  const item = data[index];
  
  return (
    <div style={{
      ...style,
      padding: '10px 15px',
      borderBottom: '1px solid #eee'
    }}>
      <div style={{
        backgroundColor: '#f9f9f9',
        padding: '15px',
        borderRadius: '8px',
        border: '1px solid #eee'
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
      </div>
    </div>
  );
});

const VirtualizedItemList = ({ items, height = 400 }) => {
  if (!items || items.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
        No items to display
      </div>
    );
  }

  return (
    <div style={{ 
      border: '1px solid #ddd', 
      borderRadius: '8px',
      overflow: 'hidden'
    }}>
      <List
        height={height}
        itemCount={items.length}
        itemSize={100} // Height of each item row
        itemData={items}
        overscanCount={5} // Render 5 extra items outside visible area for smooth scrolling
      >
        {ItemRow}
      </List>
    </div>
  );
};

export default VirtualizedItemList;