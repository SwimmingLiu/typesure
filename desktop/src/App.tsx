import { BootstrapSurface } from "./surfaces/BootstrapSurface";
import { ComposeSurface } from "./surfaces/ComposeSurface";
import { QuickRestoreSurface } from "./surfaces/QuickRestoreSurface";
import { VaultSurface } from "./surfaces/VaultSurface";
import { SURFACES, WINDOW_QUERY_PARAM } from "./lib/constants";

function getSurface() {
  const value = new URLSearchParams(window.location.search).get(WINDOW_QUERY_PARAM);
  if (value === SURFACES.compose) {
    return SURFACES.compose;
  }

  if (value === SURFACES.quickRestore) {
    return SURFACES.quickRestore;
  }

  if (value === SURFACES.vault) {
    return SURFACES.vault;
  }

  return SURFACES.bootstrap;
}

function App() {
  const surface = getSurface();

  switch (surface) {
    case SURFACES.vault:
      return <VaultSurface />;
    case SURFACES.compose:
      return <ComposeSurface />;
    case SURFACES.quickRestore:
      return <QuickRestoreSurface />;
    case SURFACES.bootstrap:
    default:
      return <BootstrapSurface />;
  }
}

export default App;
