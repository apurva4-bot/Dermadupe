import { useEffect, useState } from "react";

/** Runs an async loader whenever `key` changes, ignoring out-of-date responses. */
export function useLoad(loader, key) {
  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let current = true;
    loader()
      .then((data) => current && setState({ key, data, error: null }))
      .catch((error) => current && setState({ key, data: null, error }));
    return () => {
      current = false;
    };
    // `key` identifies the request; the loader itself is recreated every render.
  }, [key]);

  const loading = state.key !== key;
  return { loading, data: loading ? null : state.data, error: loading ? null : state.error };
}

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Dermadupe` : "Dermadupe — Find Your Skincare Dupe";
  }, [title]);
}
