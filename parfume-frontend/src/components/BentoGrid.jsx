import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import '../styles/BentoGrid.css';

const BentoGrid = () => (
  <div className="bento-grid-catalog">
    {/* Men (Large Left) */}
    <Link to="/category/men" className="bento-item bento-item-large">
      <img src="https://images.unsplash.com/photo-1590736704728-f4730bb30770?q=80&w=800&auto=format&fit=crop" alt="Men's Fragrance" className="bento-item-bg" />
      <div className="bento-item-content">
        <h3 className="bento-item-title">Men's Collection</h3>
        <span className="bento-item-btn">View all products <ArrowRight size={14} /></span>
      </div>
    </Link>

    {/* Women (Top Right) */}
    <Link to="/category/women" className="bento-item bento-item-small">
      <img src="https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?q=80&w=800&auto=format&fit=crop" alt="Women's Fragrance" className="bento-item-bg" />
      <div className="bento-item-content">
        <h3 className="bento-item-title">Women's Collection</h3>
        <span className="bento-item-btn">View all products <ArrowRight size={14} /></span>
      </div>
    </Link>

    {/* Unisex (Bottom Right) */}
    <Link to="/category/unisex" className="bento-item bento-item-small">
      <img src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?q=80&w=800&auto=format&fit=crop" alt="Unisex Fragrance" className="bento-item-bg" />
      <div className="bento-item-content">
        <h3 className="bento-item-title">Unisex Collection</h3>
        <span className="bento-item-btn">View all products <ArrowRight size={14} /></span>
      </div>
    </Link>
  </div>
);

export default BentoGrid;
