import React, { useEffect } from 'react';

const EMBED_SRC = 'https://heyzine.com/release/embed.min.js';

/**
 * Cartea răsfoibilă de pe Heyzine (codul de embed primit de la Heyzine).
 * Scriptul Heyzine transformă div-ul .heyzine-flipbook în carte. Într-o aplicație React,
 * div-ul apare abia după ce pagina e afișată, așa că încărcăm scriptul la fiecare afișare.
 */
export default function Flipbook({ url }) {
    useEffect(() => {
        const script = document.createElement('script');
        script.src = EMBED_SRC;
        script.async = true;
        document.body.appendChild(script);
        return () => script.remove();
    }, [url]);

    return (
        <div className="heyzine-flipbook" style={{ width: '100%', height: '423px', border: '1px solid lightgray' }}>
            <a href={url}>View the flipbook</a>
        </div>
    );
}
