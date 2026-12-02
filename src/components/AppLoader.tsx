import React, { useEffect, useId, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';
import { COLORS, FONTS } from '../utils';
import AppText from './AppText';
import { getScaleSize } from '../utils/scaleSize';
import { useTranslation } from 'react-i18next';
import { STRING } from '../constant';

interface AppLoaderProps {
  visible: boolean;
  signing?: boolean;
}

type LoaderEntry = {
  visible: boolean;
  signing: boolean;
};

const activeLoaders = new Map<string, LoaderEntry>();
const listeners = new Set<() => void>();
let hostMountedCount = 0;

const notifyListeners = () => {
  listeners.forEach((listener) => listener());
};

const LoaderOverlayContent: React.FC<{ signing: boolean }> = ({ signing }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.container} pointerEvents="auto">
      <View style={styles.loaderWrapper}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        {signing && (
          <AppText
            style={styles.signingText}
            font={FONTS.Inter.SemiBold}
            color={COLORS.primary}
          >
            {t(STRING.signing)}
          </AppText>
        )}
      </View>
    </View>
  );
};

/**
 * Mounted once at the root of App.tsx so any <AppLoader visible /> anywhere
 * in the tree covers the entire physical screen (above headers, tabs, and safe areas)
 * without using RN <Modal> (avoids iOS touch-freeze bugs).
 */
export const GlobalLoaderHost: React.FC = () => {
  const [, setTick] = useState(0);

  useEffect(() => {
    hostMountedCount += 1;
    const onChange = () => setTick((n) => n + 1);
    listeners.add(onChange);
    return () => {
      hostMountedCount = Math.max(0, hostMountedCount - 1);
      listeners.delete(onChange);
    };
  }, []);

  let anyVisible = false;
  let anySigning = false;
  activeLoaders.forEach((entry) => {
    if (entry.visible) {
      anyVisible = true;
      if (entry.signing) anySigning = true;
    }
  });

  if (!anyVisible) {
    return null;
  }

  return <LoaderOverlayContent signing={anySigning} />;
};

const AppLoader: React.FC<AppLoaderProps> = ({
  visible,
  signing = false,
}) => {
  const id = useId();

  useEffect(() => {
    if (visible) {
      activeLoaders.set(id, { visible: true, signing });
    } else {
      activeLoaders.delete(id);
    }
    notifyListeners();
    return () => {
      if (activeLoaders.delete(id)) {
        notifyListeners();
      }
    };
  }, [id, visible, signing]);

  // If GlobalLoaderHost is mounted at the app root, let it render the full-screen overlay.
  if (hostMountedCount > 0 || !visible) {
    return null;
  }

  return <LoaderOverlayContent signing={signing} />;
};

export default React.memo(AppLoader);

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 99999,
    elevation: 99999,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderWrapper: {
    backgroundColor: COLORS.white,
    padding: getScaleSize(24),
    borderRadius: getScaleSize(16),
    minWidth: getScaleSize(96),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  signingText: {
    marginTop: getScaleSize(10),
    textAlign: 'center',
  },
});
