import React from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '..';
import { COLORS, FONTS } from '../../utils';
import { IMAGES } from '../../assets/images';
import { getScaleSize } from '../../utils/scaleSize';
import { STRING } from '../../constant/strings';
import { formatEuro } from '../../services/healthcareImpactService';

/**
 * Compact "Your Positive Impact on Healthcare" card shown once on the shared Home screen
 * (Doctor, Intern and Care Coordinator). Figures come from the authenticated user's
 * /doctor/dashboard/overview `healthcareImpact` summary; nothing is navigable from here.
 */
export interface HealthcareSavingsCardProps {
  /** Total estimated healthcare savings (EUR, net ledger impact). */
  savingsEuro?: number | null;
  /** Estimated equivalent hospital days (eligible days). */
  eligibleDays?: number | null;
  /** Number of distinct eligible prescriptions. */
  eligiblePrescriptions?: number | null;
  /** Estimated savings of the latest still-valid contribution, when reliable. */
  latestContributionEuro?: number | null;
  loading?: boolean;
  error?: string | null;
  /** True when the backend reports the estimate as unavailable (feature disabled or failed). */
  unavailable?: boolean;
  onRetry?: () => void;
  accentColor?: string;
}

/** Shape of `healthcareImpact` in GET /doctor/dashboard/overview (all fields optional for compatibility). */
export interface DashboardHealthcareImpactSummary {
  available?: boolean;
  error?: boolean;
  currency?: string;
  cumulativeSavingsEuro?: number;
  cumulativeEligibleDays?: number;
  eligiblePrescriptionCount?: number;
  /** Backward-compatible alias of eligiblePrescriptionCount (distinct prescriptions). */
  eventCount?: number;
  lastContributionSavingsEuro?: number;
  lastContribution?: { estimatedSavingsEuro?: number } | null;
  lastUpdatedAt?: string | null;
  disclaimer?: string;
}

/**
 * Map the dashboard overview payload to card props. The backend has already resolved attribution
 * for the authenticated user, so the same mapping applies to Doctor, Intern and Care Coordinator.
 */
export const mapDashboardImpactToCardProps = (
  dashboardLoaded: boolean,
  impact?: DashboardHealthcareImpactSummary | null,
): Pick<
  HealthcareSavingsCardProps,
  | 'savingsEuro'
  | 'eligibleDays'
  | 'eligiblePrescriptions'
  | 'latestContributionEuro'
  | 'unavailable'
> => ({
  savingsEuro: impact?.cumulativeSavingsEuro ?? 0,
  eligibleDays: impact?.cumulativeEligibleDays ?? 0,
  eligiblePrescriptions: impact?.eligiblePrescriptionCount ?? impact?.eventCount ?? 0,
  latestContributionEuro: impact?.lastContribution?.estimatedSavingsEuro ?? null,
  unavailable: dashboardLoaded && (!impact || impact.available === false),
});

export const toSafeCount = (value?: number | null): number => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

export const toSafeEuro = (value?: number | null): number => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const HealthcareSavingsCard: React.FC<HealthcareSavingsCardProps> = ({
  savingsEuro,
  eligibleDays,
  eligiblePrescriptions,
  latestContributionEuro,
  loading = false,
  error = null,
  unavailable = false,
  onRetry,
  accentColor = COLORS._48B02C,
}) => {
  const { t } = useTranslation();
  const safeSavings = toSafeEuro(savingsEuro);
  const safeDays = toSafeCount(eligibleDays);
  const safePrescriptions = toSafeCount(eligiblePrescriptions);
  const safeLatest = toSafeEuro(latestContributionEuro);
  const isEmpty = safePrescriptions === 0 || safeSavings === 0;

  const renderBody = () => {
    if (loading) {
      return (
        <View style={styles.stateRow} testID="healthcare-savings-loading">
          <ActivityIndicator size="small" color={accentColor} />
          <AppText
            size={getScaleSize(11)}
            font={FONTS.Inter.Medium}
            color={COLORS._6F767E}
            style={styles.stateText}
          >
            {t(STRING.healthcareImpactLoading)}
          </AppText>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.stateRow} testID="healthcare-savings-error">
          <AppText
            size={getScaleSize(11)}
            font={FONTS.Inter.Medium}
            color={COLORS._6F767E}
            style={styles.stateTextFlex}
          >
            {t(STRING.healthcareImpactLoadError)}
          </AppText>
          {onRetry ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onRetry}
              style={styles.retryButton}
              accessibilityRole="button"
              accessibilityLabel={t(STRING.healthcareImpactRetry)}
              testID="healthcare-savings-retry"
            >
              <AppText
                size={getScaleSize(11)}
                font={FONTS.Inter.Bold}
                color={COLORS.primary}
              >
                {t(STRING.healthcareImpactRetry)}
              </AppText>
            </TouchableOpacity>
          ) : null}
        </View>
      );
    }

    if (unavailable) {
      return (
        <View style={styles.stateRow} testID="healthcare-savings-unavailable">
          <AppText
            size={getScaleSize(11)}
            font={FONTS.Inter.Medium}
            color={COLORS._6F767E}
            style={styles.stateTextFlex}
          >
            {t(STRING.healthcareImpactUnavailable)}
          </AppText>
        </View>
      );
    }

    if (isEmpty) {
      return (
        <View style={styles.stateRow} testID="healthcare-savings-empty">
          <AppText
            size={getScaleSize(11)}
            font={FONTS.Inter.Medium}
            color={COLORS._6F767E}
            style={styles.stateTextFlex}
          >
            {t(STRING.healthcareImpactEmpty)}
          </AppText>
        </View>
      );
    }

    return (
      <View testID="healthcare-savings-content">
        <AppText
          size={getScaleSize(11)}
          font={FONTS.Inter.Medium}
          color={COLORS._6F767E}
        >
          {t(STRING.healthcareImpactTotalSavingsLabel)}
        </AppText>
        <AppText
          size={getScaleSize(20)}
          font={FONTS.Inter.Bold}
          color={COLORS._48B02C}
          style={styles.totalValue}
          testID="healthcare-savings-total"
        >
          {formatEuro(safeSavings)}
        </AppText>

        <View style={styles.metricsRow}>
          <View style={styles.metric}>
            <AppText
              size={getScaleSize(14)}
              font={FONTS.Inter.Bold}
              color={COLORS._1A1D1F}
              testID="healthcare-savings-days"
            >
              {String(safeDays)}
            </AppText>
            <AppText
              size={getScaleSize(10)}
              font={FONTS.Inter.Medium}
              color={COLORS._6F767E}
            >
              {t(STRING.healthcareImpactEquivalentDays)}
            </AppText>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metric}>
            <AppText
              size={getScaleSize(14)}
              font={FONTS.Inter.Bold}
              color={COLORS._1A1D1F}
              testID="healthcare-savings-prescriptions"
            >
              {String(safePrescriptions)}
            </AppText>
            <AppText
              size={getScaleSize(10)}
              font={FONTS.Inter.Medium}
              color={COLORS._6F767E}
            >
              {t(STRING.healthcareImpactEligiblePrescriptions)}
            </AppText>
          </View>
        </View>

        {safeLatest > 0 ? (
          <AppText
            size={getScaleSize(11)}
            font={FONTS.Inter.Medium}
            color={COLORS._1A1D1F}
            style={styles.latest}
            testID="healthcare-savings-latest"
          >
            {t(STRING.healthcareImpactLatestContribution, {
              amount: formatEuro(safeLatest),
            })}
          </AppText>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.card} testID="healthcare-savings-card">
      <View style={styles.headerRow}>
        <View style={styles.iconWrap}>
          <Image
            source={IMAGES.ic_healthcare_impact_graph}
            style={styles.icon}
          />
        </View>
        <View style={styles.headerText}>
          <AppText
            size={getScaleSize(13)}
            font={FONTS.Inter.Bold}
            color={COLORS._1A1D1F}
            numberOfLines={2}
          >
            {t(STRING.healthcareImpactHomeTitle)}
          </AppText>
          <AppText
            size={getScaleSize(11)}
            font={FONTS.Inter.Medium}
            color={COLORS._6F767E}
            numberOfLines={2}
            style={styles.subtitle}
          >
            {t(STRING.healthcareImpactHomeSubtitle)}
          </AppText>
        </View>
      </View>

      <View style={styles.body}>{renderBody()}</View>

      <AppText
        size={getScaleSize(9)}
        font={FONTS.Inter.Regular}
        color={COLORS._6F767E}
        lineHeight={getScaleSize(12)}
        style={styles.disclaimer}
        testID="healthcare-savings-disclaimer"
      >
        {t(STRING.healthcareImpactHomeDisclaimer)}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: getScaleSize(18),
    marginTop: getScaleSize(12),
    marginBottom: getScaleSize(8),
    paddingHorizontal: getScaleSize(12),
    paddingVertical: getScaleSize(12),
    borderRadius: getScaleSize(14),
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: getScaleSize(12),
  },
  iconWrap: {
    width: getScaleSize(42),
    height: getScaleSize(42),
    borderRadius: getScaleSize(12),
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: getScaleSize(24),
    height: getScaleSize(24),
    resizeMode: 'contain',
    tintColor: COLORS._48B02C,
  },
  headerText: {
    flex: 1,
  },
  subtitle: {
    marginTop: getScaleSize(2),
  },
  body: {
    marginTop: getScaleSize(10),
  },
  totalValue: {
    marginTop: getScaleSize(2),
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: getScaleSize(8),
    backgroundColor: COLORS.white,
    borderRadius: getScaleSize(10),
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingVertical: getScaleSize(8),
  },
  metric: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: getScaleSize(6),
  },
  metricDivider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: '#BBF7D0',
  },
  latest: {
    marginTop: getScaleSize(8),
  },
  stateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stateText: {
    marginLeft: getScaleSize(8),
  },
  stateTextFlex: {
    flex: 1,
  },
  retryButton: {
    marginLeft: getScaleSize(8),
    backgroundColor: COLORS.white,
    borderRadius: getScaleSize(20),
    paddingHorizontal: getScaleSize(12),
    paddingVertical: getScaleSize(6),
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  disclaimer: {
    marginTop: getScaleSize(10),
  },
});

export default HealthcareSavingsCard;
