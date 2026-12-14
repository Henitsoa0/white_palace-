import React, { useEffect, useRef, useState } from 'react';
export const Reveal = ({ children, delay = 0, duration = 800, direction = 'up', className = '', distance = 32, threshold = 0.12, }) => {
    const [isVisible, setIsVisible] = useState(false);
    const ref = useRef(null);
    useEffect(() => {
        // Check for prefers-reduced-motion
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setIsVisible(true);
            return;
        }
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsVisible(true);
                if (ref.current) {
                    observer.unobserve(ref.current);
                }
            }
        }, {
            threshold,
            rootMargin: '0px 0px -40px 0px',
        });
        if (ref.current) {
            observer.observe(ref.current);
        }
        return () => {
            if (ref.current)
                observer.unobserve(ref.current);
        };
    }, [threshold]);
    const getTransform = () => {
        if (isVisible)
            return 'translate3d(0, 0, 0)';
        switch (direction) {
            case 'up':
                return `translate3d(0, ${distance}px, 0)`;
            case 'down':
                return `translate3d(0, -${distance}px, 0)`;
            case 'left':
                return `translate3d(${distance}px, 0, 0)`;
            case 'right':
                return `translate3d(-${distance}px, 0, 0)`;
            case 'fade':
            case 'none':
            default:
                return 'translate3d(0, 0, 0)';
        }
    };
    return (<div ref={ref} className={className} style={{
            opacity: isVisible ? 1 : 0,
            transform: getTransform(),
            transition: `opacity ${duration}ms cubic-bezier(0.16, 1, 0.3, 1), transform ${duration}ms cubic-bezier(0.16, 1, 0.3, 1)`,
            transitionDelay: `${delay}ms`,
            willChange: isVisible ? 'auto' : 'opacity, transform',
        }}>
      {children}
    </div>);
};
