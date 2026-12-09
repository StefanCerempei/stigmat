import { useEffect } from 'react';

/**
 * Fiecare pagină își păstrează stilul original: clasa de pe <body> (page-home, page-comanda, page-admin)
 * activează doar CSS-ul paginii respective, ca stilurile să nu se amestece între ele.
 */
export function usePage(bodyClass, title) {
    useEffect(() => {
        const previous = document.body.className;
        document.body.className = bodyClass;
        if (title) document.title = title;
        return () => {
            document.body.className = previous;
        };
    }, [bodyClass, title]);
}
