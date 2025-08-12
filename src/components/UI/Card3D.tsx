import React, { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface Card3DProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

const Card3D: React.FC<Card3DProps> = ({ 
  children, 
  className = '', 
  hover = true,
  onClick 
}) => {
  return (
    <motion.div
      whileHover={hover ? { 
        y: -8, 
        rotateX: 5,
        rotateY: 5,
        scale: 1.02
      } : {}}
      whileTap={{ scale: 0.98 }}
      transition={{ 
        type: "spring", 
        stiffness: 300, 
        damping: 20 
      }}
      onClick={onClick}
      className={`
        relative bg-gradient-to-br from-gray-800/50 to-gray-900/50 
        backdrop-blur-lg border border-cyan-500/20 rounded-2xl 
        shadow-2xl shadow-cyan-500/10 hover:shadow-cyan-500/20
        transform-gpu perspective-1000 cursor-pointer
        ${className}
      `}
      style={{
        transformStyle: 'preserve-3d',
      }}
    >
      {/* Glow effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 to-green-500/5 rounded-2xl blur-xl" />
      
      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>
      
      {/* Border glow */}
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-cyan-500/20 to-green-500/20 opacity-0 hover:opacity-100 transition-opacity duration-300 blur-sm" />
    </motion.div>
  );
};

export default Card3D;