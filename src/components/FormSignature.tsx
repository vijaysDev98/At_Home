import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  Linking,
} from 'react-native';
import { InAppBrowser } from 'react-native-inappbrowser-reborn';
import { useDispatch } from 'react-redux';

import AppText from './AppText';
import { COLORS, FONTS } from '../utils';
import { getScaleSize } from '../utils/scaleSize';
import { setLoading } from '../actions/common/commonSlice';
import signatureApi from '../services/signature';
import { serviceRequestApi } from '../services/serviceRequestApi';
import { FORM_STATUS, SHOW_TOAST, STRING } from '../constant';
import NavigationService from '../navigation/NavigationService';
import { IMAGES } from '../assets/images';
import moment from 'moment';
import { capitalizeFirstLetter } from '../constant/smallFunctions';
import { useTranslation } from 'react-i18next';
import { useBiometricAuth } from '../hooks/useBiometricAuth';
import SecurityAlertModal from './SecurityAlertModal';
import DocuSignRedirectModal from './DocuSignRedirectModal';
import PatientChoiceAttestationModal from './PatientChoiceAttestationModal';

export interface FormSignatureProps {
  title?: string;
  readOnly?: boolean;
  requestData: any;
  patientData?: any;
  onSignatureCompleted?: () => void;
  onSigningStart?: () => void;
  onSigningEnd?: () => void;
  onGoBack?: () => void;
  /** When false, sign is triggered only via ref (e.g. sticky footer). */
  showInlineSignButton?: boolean;
  /** Renders modals + signing logic only (no signature card on screen). */
  hideUI?: boolean;
}

export type FormSignatureHandle = {
  triggerSign: () => void;
};

const FormSignature = React.forwardRef<FormSignatureHandle, FormSignatureProps>(({
  title = STRING.physicianSignature,
  readOnly = false,
  requestData,
  patientData,
  onSignatureCompleted,
  onSigningStart,
  onSigningEnd,
  onGoBack,
  showInlineSignButton = true,
  hideUI = false,
}, ref) => {
  const [showPatientChoiceAttestation, setShowPatientChoiceAttestation] =
    React.useState(false);
  const [showDocuSignRedirect, setShowDocuSignRedirect] = React.useState(false);
  const [showSecurityAlert, setShowSecurityAlert] = React.useState(false);
  const { t, i18n } = useTranslation();
  const requestId = requestData?._id || requestData?.id;
  const dispatch = useDispatch();
  const {
    authenticate,
    isAuthenticating,
    error,
    biometryType,
    checkAvailability,
  } = useBiometricAuth({
    title: t(STRING.authorizeSignature),
  });

  const isSigned = !!requestData?.digitalSignature?.signatureData;

  const handleSignPress = React.useCallback(() => {
    setShowPatientChoiceAttestation(true);
  }, []);

  React.useImperativeHandle(
    ref,
    () => ({
      triggerSign: () => {
        if (!requestData?.digitalSignature?.signatureData) {
          handleSignPress();
        }
      },
    }),
    [handleSignPress, requestData?.digitalSignature?.signatureData],
  );

  if (!readOnly || readOnly === null) {
    return null;
  }

  /**
   * Poll signature status until document is signed or an error occurs.
   * Loader stays ON for the entire duration of this function.
   * Returns true only when signing is confirmed complete.
   */
  const pollSignatureStatus = async (
    id: string,
    maxAttempts: number = 60,
  ): Promise<boolean> => {
    let attempts = 0;

    while (attempts < maxAttempts) {
      try {
        const response = await signatureApi.getSignatureStatus(id);
        if (!response?.success) {
          SHOW_TOAST(response?.data?.message || response?.message, 'error');
          return false;
        }

        const data = response?.data;
        const isCompleted = data?.formStatus === FORM_STATUS.SIGNED;

        if (isCompleted) {
          return true;
        }

        await new Promise<void>(resolve => setTimeout(resolve, 2000));
        attempts++;
      } catch (error: any) {
        SHOW_TOAST(error?.response?.data?.message || error?.message, 'error');
        return false;
      }
    }

    SHOW_TOAST(t(STRING.signatureTimeout), 'error');
    return false;
  };

  const openSigningUrl = async (url: string, id: string) => {
    onSigningStart?.();

    const isBrowserAvailable = await InAppBrowser.isAvailable();

    // Fallback if browser not available — open externally and stop,
    // we can't poll reliably after handing off to an external browser
    if (!isBrowserAvailable) {
      await Linking.openURL(url);
      onSigningEnd?.();
      return;
    }

    const redirectUrl = 'athome://docusign/callback';

    // Open DocuSign — loader is already ON (set by handleSignature)
    // InAppBrowser.openAuth resolves only when the browser is closed/redirected
    const authResult = await InAppBrowser.openAuth(url, redirectUrl, {
      dismissButtonStyle: 'close',
      preferredBarTintColor: COLORS.primary,
      preferredControlTintColor: COLORS.white,
      readerMode: false,
      animated: true,
      modalPresentationStyle: 'fullScreen',
      modalTransitionStyle: 'coverVertical',
      enableBarCollapsing: false,
      ephemeralWebSession: false,
      showTitle: true,
      toolbarColor: COLORS.primary,
      secondaryToolbarColor: COLORS.black,
      navigationBarColor: COLORS.black,
      navigationBarDividerColor: COLORS.white,
      enableUrlBarHiding: true,
      enableDefaultShare: false,
      forceCloseOnRedirection: true,
    });

    // type === 'cancel'  → user manually closed the browser before completing
    // type === 'dismiss' → browser dismissed without a redirect (treat same as cancel)
    // type === 'success' → DocuSign redirected back to athome://docusign/callback,
    //                      meaning the user finished the DocuSign flow (signed or declined).
    //                      The webhook may not have fired yet — poll until server confirms.

    if (authResult?.type === 'cancel') {
      onSigningEnd?.();
      dispatch(setLoading(false));
      SHOW_TOAST(t(STRING.signingCancelled), 'info');
      return;
    }

    // Redirect landed (type === 'success') — loader stays ON while we wait
    // for the webhook to mark the request as signed on the server
    const isCompleted = await pollSignatureStatus(id);

    if (isCompleted) {
      try {
        await serviceRequestApi.releaseFormLock(id);
      } catch {
        // Non-fatal — proceed even if lock release fails
      }
      SHOW_TOAST(t(STRING.documentSignedSuccessfully), 'success');
      if (onSignatureCompleted) {
        await onSignatureCompleted();
        onSigningEnd?.();
        dispatch(setLoading(false));
      } else {
        if (onGoBack) {
          onGoBack();
        } else {
          NavigationService.goBack();
        }
        setTimeout(() => {
          onSigningEnd?.();
          dispatch(setLoading(false));
        }, 300);
      }
    } else {
      // Polling failed or timed out — just close the loader, stay on screen
      onSigningEnd?.();
      dispatch(setLoading(false));
    }
  };

  const handleAttestationConfirmed = () => {
    setShowPatientChoiceAttestation(false);
    setShowDocuSignRedirect(true);
  };

  const proceedWithSigningFlow = async () => {
    setShowDocuSignRedirect(false);
    const sensorInfo = await checkAvailability();
    const hasBiometrics = sensorInfo?.available;
    const hasDeviceCredential = sensorInfo?.isDeviceSecure;

    if (sensorInfo && !hasBiometrics && !hasDeviceCredential) {
      setShowSecurityAlert(true);
    } else {
      const result = await authenticate({
        reason: t(STRING.confirmToSignThisDocument),
      });

      if (result.success) {
        handleSignature();
        // proceed into your actual signing flow
        // onVerified();
      } else {
        // result.error is a friendly message already
        console.log('error', result);
        // SHOW_TOAST(result.error, 'error');
        // Alert.alert('Authentication failed', result.error ?? 'Please try again');
      }
    }
  };

  const handleSignature = async () => {
    // Turn loader ON once here — it stays on until openSigningUrl explicitly turns it off
    dispatch(setLoading(true));
    try {
      const response = await signatureApi.initiateSignature(requestId);

      if (!response?.success) {
        SHOW_TOAST(response?.data?.message || response?.message, 'error');
        onSigningEnd?.();
        dispatch(setLoading(false));
        return;
      }

      const signingUrl = response?.data?.signingUrl;
      if (!signingUrl) {
        onSigningEnd?.();
        dispatch(setLoading(false));
        return;
      }

      // openSigningUrl owns the loader from this point forward
      await openSigningUrl(signingUrl, requestId);
    } catch (error: any) {
      SHOW_TOAST(error?.response?.data?.message || error?.message, 'error');
      onSigningEnd?.();
      dispatch(setLoading(false));
    }
  };

  const signingModals = (
    <>
      <PatientChoiceAttestationModal
        visible={showPatientChoiceAttestation}
        onClose={() => setShowPatientChoiceAttestation(false)}
        onConfirm={handleAttestationConfirmed}
        requestData={requestData}
        patientData={patientData}
      />

      <DocuSignRedirectModal
        visible={showDocuSignRedirect}
        onClose={() => setShowDocuSignRedirect(false)}
        onContinue={proceedWithSigningFlow}
      />

      <SecurityAlertModal
        visible={showSecurityAlert}
        onCancel={() => setShowSecurityAlert(false)}
        onProceed={() => {
          setShowSecurityAlert(false);
          handleSignature();
        }}
      />
    </>
  );

  if (hideUI) {
    return signingModals;
  }

  return (
    <View style={styles.container}>
      <AppText
        size={getScaleSize(15)}
        font={FONTS.Inter.SemiBold}
        style={styles.title}
      >
        {t(title)}
      </AppText>

      <View style={styles.card}>
        <View style={styles.signatureContainer}>
          {isSigned ? (
            <>
              <Image
                source={IMAGES.serviceCompletedCheck}
                resizeMode="contain"
                style={styles.signatureImage}
              />
              <AppText
                size={getScaleSize(14)}
                color={COLORS.completed}
                style={{ marginTop: getScaleSize(10) }}
                font={FONTS.Inter.SemiBold}
              >
                {t(STRING.signed)}
              </AppText>
            </>
          ) : showInlineSignButton ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleSignPress}
              style={styles.signButton}
            >
              <AppText
                size={getScaleSize(14)}
                color={COLORS.primary}
                font={FONTS.Inter.SemiBold}
              >
                {t(STRING.proceedToSignTheForm)}
              </AppText>
            </TouchableOpacity>
          ) : (
            <AppText
              size={getScaleSize(13)}
              color={COLORS._6F767E}
              font={FONTS.Inter.Medium}
              style={styles.signHintText}
            >
              {t(STRING.formReviewSignHintFooter)}
            </AppText>
          )}
        </View>

        <View style={styles.divider} />

        <View style={styles.footerRow}>
          <AppText
            size={getScaleSize(13)}
            color={COLORS._6B7280}
            font={FONTS.Inter.Medium}
            numberOfLines={1}
            style={styles.doctorName}
          >
            {capitalizeFirstLetter(
              requestData?.doctorId?.fullName ||
              capitalizeFirstLetter(
                requestData?.doctorId?.fName +
                ' ' +
                requestData?.doctorId?.lName,
              ),
            )}
          </AppText>

          {requestData?.digitalSignature?.signedAt && (
            <AppText
              size={getScaleSize(13)}
              color={COLORS._6B7280}
              font={FONTS.Inter.Medium}
            >
              {moment(requestData?.digitalSignature?.signedAt)
                .locale(i18n?.language || 'en')
                .format('DD MMM YYYY')}
            </AppText>
          )}
        </View>
      </View>

      {signingModals}
    </View>
  );
});

FormSignature.displayName = 'FormSignature';

const styles = StyleSheet.create({
  container: {},

  title: {
    marginBottom: getScaleSize(14),
    color: COLORS.black,
  },

  card: {
    backgroundColor: COLORS._F8F8F8,
    borderRadius: getScaleSize(22),
    borderWidth: 1,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderColor: COLORS._E7E7E7,
    paddingVertical: getScaleSize(24),
    paddingHorizontal: getScaleSize(18),
  },

  signatureContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: getScaleSize(110),
  },

  signatureImage: {
    width: getScaleSize(50),
    height: getScaleSize(50),
  },

  signButton: {
    paddingHorizontal: getScaleSize(24),
    paddingVertical: getScaleSize(12),
    borderRadius: getScaleSize(12),
    minWidth: getScaleSize(140),
    alignItems: 'center',
    justifyContent: 'center',
  },

  signHintText: {
    textAlign: 'center',
    paddingHorizontal: getScaleSize(12),
  },

  divider: {
    height: 1,
    backgroundColor: COLORS._E4E4E7,
    marginTop: getScaleSize(18),
    marginBottom: getScaleSize(16),
  },

  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  doctorName: {
    flex: 1,
    marginRight: getScaleSize(10),
  },
});

export default FormSignature;
