import { useCallback, useEffect, useState } from 'react';
import { CmsProvider } from './context/CmsContext.jsx';
import { StoreProvider } from './context/StoreContext.jsx';
import { Navbar } from './components/Navbar.jsx';
import { Gallery3DViewport } from './components/Gallery3DViewport.jsx';
import { ProductDetailView } from './components/ProductDetailView.jsx';
import { CollectionTemplate } from './components/CollectionTemplate.jsx';
import { InfoPageTemplate } from './components/InfoPageTemplate.jsx';
import { BagDrawer } from './components/BagDrawer.jsx';
import { SearchModal } from './components/SearchModal.jsx';
import { ViewInRoomModal } from './components/ViewInRoomModal.jsx';
import { SavedModal } from './components/SavedModal.jsx';
import { CmsEditorDrawer } from './components/CmsEditorDrawer.jsx';

function ZestwellShell() {
  const [fontsReady, setFontsReady] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [failsafeReady, setFailsafeReady] = useState(false);

  useEffect(() => {
    let active = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (active) setFontsReady(true);
      });
    } else {
      setFontsReady(true);
    }

    const timer = window.setTimeout(() => {
      if (active) setFailsafeReady(true);
    }, 4000);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const introReady = (fontsReady && sceneReady) || failsafeReady;

  return (
    <div className={introReady ? 'zw-intro-ready' : ''}>
      <Navbar />
      <Gallery3DViewport
        introReady={introReady}
        onSceneReady={handleSceneReady}
      />
      <CollectionTemplate />
      <InfoPageTemplate />
      <ProductDetailView />
      <BagDrawer />
      <SearchModal />
      <ViewInRoomModal />
      <SavedModal />
      <CmsEditorDrawer />
    </div>
  );
}

export default function App() {
  return (
    <CmsProvider>
      <StoreProvider>
        <ZestwellShell />
      </StoreProvider>
    </CmsProvider>
  );
}
