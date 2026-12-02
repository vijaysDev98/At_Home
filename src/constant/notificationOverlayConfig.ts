import { ImageSourcePropType } from 'react-native';
import { IMAGES } from '../assets/images';
import { SCREENS } from '../navigation/routes';
import { STRING } from './strings';
import { NotificationOverlayPayload } from '../actions/common/notificationOverlaySlice';

export interface OverlayConfigItem {
  image: ImageSourcePropType;
  imageFr?: ImageSourcePropType;
  ctaLabel: string;
  defaultTitle?: string;
  defaultMessage?: string;
  getNavigationTarget: (
    payload?: NotificationOverlayPayload | null,
    fullRequestData?: any,
  ) => Array<{ name: string; params?: object }>;
}

const formSignatureConfig: OverlayConfigItem = {
  image: IMAGES.overlay_forms_sign_en,
  imageFr: IMAGES.overlay_forms_sign_fr,
  ctaLabel: STRING.signNow,
  defaultTitle: 'Forms to Sign',
  defaultMessage:
    'You have received forms to sign according to your instructions. Please review and sign.',
  getNavigationTarget: (payload, fullRequestData) => {
    const targetRequestId =
      payload?.requestId ||
      payload?.referenceId ||
      fullRequestData?.id ||
      (fullRequestData as any)?._id;
    const requestObj =
      fullRequestData ||
      (targetRequestId ? { id: targetRequestId, ...payload } : null);
    return [
      { name: SCREENS.DOCTOR_BOTTOM_TABS },
      {
        name: SCREENS.FORM_REVIEW_SCREEN,
        params: {
          request: requestObj,
          requestId: targetRequestId,
          action: 'edit',
        },
      },
    ];
  },
};

const preRequestAcceptedConfig: OverlayConfigItem = {
  image: IMAGES.overlay_care_accepted_en,
  imageFr: IMAGES.overlay_care_accepted_fr,
  ctaLabel: STRING.continue,
  defaultTitle: 'Healthcare Provider Accepted',
  defaultMessage:
    'The healthcare provider has accepted the care of the patient',
  getNavigationTarget: (payload, fullRequestData) => {
    const targetRequestId =
      payload?.requestId ||
      payload?.referenceId ||
      fullRequestData?.id ||
      (fullRequestData as any)?._id;
    const requestObj =
      fullRequestData ||
      (targetRequestId ? { id: targetRequestId, ...payload } : null);
    return [
      { name: SCREENS.DOCTOR_BOTTOM_TABS },
      {
        name: SCREENS.CREATE_DISCHARGE_REQUEST,
        params: {
          request: requestObj,
          requestId: targetRequestId,
          isEdit: true,
          isAccepted: true,
          isRejected: false,
        },
      },
    ];
  },
};

const requestClaimedConfig: OverlayConfigItem = {
  image: IMAGES.overlay_care_started_en,
  imageFr: IMAGES.overlay_care_started_fr,
  ctaLabel: STRING.continue,
  defaultTitle: 'Care Started',
  defaultMessage:
    'Your healthcare provider has started the care for the patient.',
  getNavigationTarget: (payload, fullRequestData) => {
    const targetRequestId =
      payload?.requestId ||
      payload?.referenceId ||
      fullRequestData?.id ||
      (fullRequestData as any)?._id;
    const requestObj =
      fullRequestData ||
      (targetRequestId ? { id: targetRequestId, ...payload } : null);
    return [
      { name: SCREENS.DOCTOR_BOTTOM_TABS },
      {
        name: SCREENS.FORMS_SCREEN,
        params: {
          request: requestObj,
          actionType: 'read',
        },
      },
    ];
  },
};

const profileUnderReviewConfig: OverlayConfigItem = {
  image: IMAGES.overlay_profile_review_en,
  imageFr: IMAGES.overlay_profile_review_fr,
  ctaLabel: STRING.continue,
  defaultTitle: 'Profile Under Review',
  defaultMessage:
    'Your profile has been completed and is now under review by administrator.',
  getNavigationTarget: () => [
    { name: SCREENS.DOCTOR_BOTTOM_TABS },
    { name: SCREENS.REGISTER_SUCCESS },
  ],
};

const contactProviderConfig: OverlayConfigItem = {
  image: IMAGES.overlay_contact_provider_en,
  imageFr: IMAGES.overlay_contact_provider_fr,
  ctaLabel: STRING.callNow,
  defaultTitle: 'Contact Healthcare Provider',
  defaultMessage: 'You are about to contact a healthcare provider by phone.',
  getNavigationTarget: () => [
    { name: SCREENS.DOCTOR_BOTTOM_TABS },
    { name: SCREENS.PROVIDERS_CALL_LIST },
  ],
};

const careSecuredConfig: OverlayConfigItem = {
  image: IMAGES.overlay_care_secured_en,
  imageFr: IMAGES.overlay_care_secured_fr,
  ctaLabel: STRING.signNow,
  defaultTitle: 'Thank you Doctor',
  defaultMessage:
    'Thank you Doctor, for choosing the AT-Home application to organize home care.',
  getNavigationTarget: (payload) => [
    {
      name: SCREENS.DOCTOR_BOTTOM_TABS,
      params: { screen: SCREENS.DOCTOR_REQUEST },
    },
    {
      name: SCREENS.FORM_REVIEW_SCREEN,
      params: {
        request: payload?.request || { id: payload?.requestId },
        fromCreate: true,
      },
    },
  ],
};

export const NOTIFICATION_OVERLAY_CONFIG: Record<string, OverlayConfigItem> = {
  formSignature: formSignatureConfig,
  formUpdate: formSignatureConfig,
  formSubmission: formSignatureConfig,
  awaitingSignature: formSignatureConfig,
  signForm: formSignatureConfig,
  preRequestAccepted: preRequestAcceptedConfig,
  requestClaimed: requestClaimedConfig,
  careStarted: requestClaimedConfig,
  profileUnderReview: profileUnderReviewConfig,
  doctorRegistration: profileUnderReviewConfig,
  contactProvider: contactProviderConfig,
  careSecured: careSecuredConfig,
  docFormSubmitted: careSecuredConfig,
};

/**
 * Safely parses and normalizes data + metadata from notification payload
 */
export function extractNotificationInfo(data: any) {
  if (!data) {
    return {
      type: '',
      requestId: '',
      formId: '',
      patientName: '',
      isSubmitForReview: false,
      metadata: {} as any,
    };
  }

  // Handle Firebase RemoteMessage wrapping
  const payload = data?.data || data;

  let metadata: any = {};
  if (typeof payload.metadata === 'string') {
    try {
      metadata = JSON.parse(payload.metadata);
    } catch (e) {
      metadata = {};
    }
  } else if (payload.metadata && typeof payload.metadata === 'object') {
    metadata = payload.metadata;
  }

  const type =
    payload.type ||
    payload.notificationType ||
    payload.notification_type ||
    metadata?.type ||
    metadata?.notificationType ||
    metadata?.notification_type ||
    '';

  const rawTitle = String(
    payload.title ||
    data?.notification?.title ||
    metadata?.title ||
    metadata?.resolvedCopy?.title ||
    '',
  ).toLowerCase();

  const rawMessage = String(
    payload.message ||
    payload.body ||
    data?.notification?.body ||
    metadata?.message ||
    metadata?.resolvedCopy?.message ||
    '',
  ).toLowerCase();

  const isTitleSignatureMatch =
    rawTitle.includes('providerformsubmitted') ||
    rawTitle.includes('providerinitiatedformsubmitted') ||
    rawTitle.includes('review and signature') ||
    rawTitle.includes('examen et signature') ||
    rawTitle.includes('submitted for review') ||
    rawTitle.includes('soumis pour examen') ||
    rawTitle.includes('awaiting your review') ||
    rawTitle.includes('en attente de votre examen') ||
    rawTitle.includes('attente de signature') ||
    rawMessage.includes('review and signature') ||
    rawMessage.includes('examen et signature') ||
    rawMessage.includes('awaiting your review') ||
    rawMessage.includes('en attente de votre examen');

  const isSubmitForReview =
    payload.submitForReview === true ||
    payload.submitForReview === 'true' ||
    payload.submitForReview === 1 ||
    payload.submitForReview === '1' ||
    metadata?.submitForReview === true ||
    metadata?.submitForReview === 'true' ||
    metadata?.submitForReview === 1 ||
    metadata?.submitForReview === '1' ||
    payload.action === 'sign' ||
    metadata?.action === 'sign' ||
    payload.action === 'submitForReview' ||
    metadata?.action === 'submitForReview' ||
    metadata?.actionType === 'formSubmit' ||
    metadata?.providerAssociated === true ||
    payload.status === 'awaitingSignature' ||
    metadata?.status === 'awaitingSignature' ||
    isTitleSignatureMatch;

  // Priority order matching exact MongoDB ObjectId resolution:
  const requestId =
    payload.serviceRequestId ||
    (payload.referenceType === 'serviceRequest' && payload.referenceId ? payload.referenceId : '') ||
    metadata?.serviceRequestId ||
    (metadata?.referenceType === 'serviceRequest' && metadata?.referenceId
      ? metadata?.referenceId
      : '') ||
    metadata?.requestId ||
    payload.requestId ||
    payload.referenceId ||
    metadata?.referenceId ||
    '';

  const formId =
    payload.formId || metadata?.formId || payload.form_id || metadata?.form_id || '';

  const patientName =
    payload.patientName ||
    metadata?.patientName ||
    payload.patient_name ||
    metadata?.patient_name ||
    payload.patientFullName ||
    metadata?.patientFullName ||
    (typeof payload.patient === 'object'
      ? payload.patient?.fullName || payload.patient?.name
      : typeof payload.patient === 'string'
        ? payload.patient
        : '') ||
    (typeof metadata?.patient === 'object'
      ? metadata?.patient?.fullName || metadata?.patient?.name
      : typeof metadata?.patient === 'string'
        ? metadata?.patient
        : '') ||
    '';

  return {
    type: String(type).trim(),
    requestId: requestId ? String(requestId) : '',
    formId: formId ? String(formId) : '',
    patientName: patientName ? String(patientName) : '',
    isSubmitForReview,
    metadata,
  };
}

/**
 * Resolves the configuration key for an incoming notification data payload.
 * Returns null if this notification should not trigger the illustrated overlay.
 */
export function resolveOverlayKey(data: any): string | null {
  if (!data) return null;

  const info = extractNotificationInfo(data);
  const typeLower = info.type.toLowerCase();

  // Registration / intern approval / already-signed notifications must never open the Sign Now popup
  if (
    typeLower.includes('registration') ||
    typeLower === 'internvalidation' ||
    typeLower.includes('formsigned') ||
    typeLower === 'signed'
  ) {
    return null;
  }

  // Match form signature notifications ("Sign Now" overlay):
  // When provider submits for review, or direct signing notification types:
  // e.g. 'formSignature', 'signForm', 'awaitingSignature', or when isSubmitForReview is true.
  // Note: Plain form updates/draft saves without submitForReview will NOT show the Sign Now popup.
  if (
    info.isSubmitForReview ||
    info.type === 'formSignature' ||
    info.type === 'signForm' ||
    info.type === 'awaitingSignature' ||
    typeLower.includes('formsig') ||
    typeLower.includes('signform') ||
    typeLower.includes('awaitingsign')
  ) {
    return 'formSignature';
  }

  // Pre-request accepted
  if (
    info.type === 'preRequestAccepted' ||
    typeLower === 'prerequestaccepted'
  ) {
    return 'preRequestAccepted';
  }

  // Care started / claimed
  if (
    info.type === 'requestClaimed' ||
    info.type === 'careStarted' ||
    typeLower === 'requestclaimed' ||
    typeLower === 'carestarted'
  ) {
    return 'requestClaimed';
  }

  return null;
}
