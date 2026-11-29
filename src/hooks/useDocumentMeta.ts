import { useEffect } from 'react';

interface DocumentMetaOptions {
  title: string;
  description?: string;
  canonicalPath?: string;
  imageUrl?: string;
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let tag = document.querySelector(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export function useDocumentMeta({
  title,
  description,
  canonicalPath,
  imageUrl,
}: DocumentMetaOptions): void {
  useEffect(() => {
    document.title = title;

    if (description) {
      setMetaTag('name', 'description', description);
      setMetaTag('property', 'og:description', description);
    }
    setMetaTag('property', 'og:title', title);

    if (typeof window !== 'undefined') {
      const origin = window.location.origin;
      const resolvedImage = imageUrl || `${origin}/icons/icon-512.png`;
      setMetaTag('property', 'og:image', resolvedImage);
      setMetaTag('name', 'twitter:image', resolvedImage);

      if (canonicalPath) {
        const href = `${origin}${canonicalPath}`;
        setMetaTag('property', 'og:url', href);
        let link = document.querySelector('link[rel="canonical"]');
        if (!link) {
          link = document.createElement('link');
          link.setAttribute('rel', 'canonical');
          document.head.appendChild(link);
        }
        link.setAttribute('href', href);
      }
    }
  }, [title, description, canonicalPath, imageUrl]);
}
