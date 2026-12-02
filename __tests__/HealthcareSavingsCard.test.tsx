import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { TouchableOpacity } from 'react-native';
import HealthcareSavingsCard, {
  mapDashboardImpactToCardProps,
} from '../src/components/doctor/HealthcareSavingsCard';
import { formatEuro } from '../src/services/healthcareImpactService';
import { dashboardApi } from '../src/services/dashboard';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, string>) =>
      key.replace(/{{(\w+)}}/g, (_: string, name: string) => String(opts?.[name] ?? '')),
  }),
}));

jest.mock('../src/components', () => {
  const ReactLib = require('react');
  const { Text } = require('react-native');
  return {
    AppText: ({ children, ...props }: any) => ReactLib.createElement(Text, props, children),
  };
});

jest.mock('../src/assets/images', () => ({
  IMAGES: { ic_healthcare_impact_graph: 1 },
}));

const mockGet = jest.fn();
jest.mock('../src/api', () => ({
  API: { Instance: { get: (...args: any[]) => mockGet(...args) } },
}));

declare const __dirname: string;

const normalizeSpaces = (s: string) => s.replace(/[  ]/g, ' ');

const collectText = (renderer: any): string => {
  const walk = (node: any): string => {
    if (node == null) return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(walk).join(' ');
    if (node.children) return node.children.map(walk).join(' ');
    return '';
  };
  return normalizeSpaces(walk(renderer.toJSON()));
};

const render = async (element: React.ReactElement) => {
  let renderer: any;
  await act(async () => {
    renderer = ReactTestRenderer.create(element);
  });
  return renderer;
};

const byTestId = (renderer: any, id: string) =>
  renderer.root.findAll((n: any) => n.props?.testID === id && typeof n.type === 'string');

const HEADING = 'Your Positive Impact on Healthcare';
const SUPPORTING = 'Understanding the value of your clinical decisions.';
const DISCLAIMER_START = 'These figures are indicative estimates';

/** Dashboard overview payloads as returned by the backend for each authenticated role. */
const ROLE_PAYLOADS = {
  doctor: {
    available: true,
    cumulativeSavingsEuro: 10950,
    cumulativeEligibleDays: 15,
    eligiblePrescriptionCount: 1,
    eventCount: 1,
    lastContribution: { estimatedSavingsEuro: 10950 },
  },
  intern: {
    available: true,
    cumulativeSavingsEuro: 2190,
    cumulativeEligibleDays: 3,
    eligiblePrescriptionCount: 1,
    eventCount: 1,
    lastContribution: { estimatedSavingsEuro: 2190 },
  },
  careCoordinator: {
    available: true,
    cumulativeSavingsEuro: 7300,
    cumulativeEligibleDays: 10,
    eligiblePrescriptionCount: 2,
    eventCount: 2,
    lastContribution: { estimatedSavingsEuro: 4380 },
  },
};

describe('HealthcareSavingsCard — role cards (Doctor, Intern, Care Coordinator)', () => {
  it.each([
    ['doctor', '€10 950', '15', '1', 'Latest contribution: €10 950'],
    ['intern', '€2 190', '3', '1', 'Latest contribution: €2 190'],
    ['careCoordinator', '€7 300', '10', '2', 'Latest contribution: €4 380'],
  ])(
    '%s sees their own attributed cumulative impact',
    async (role, total, days, prescriptions, latest) => {
      const props = mapDashboardImpactToCardProps(
        true,
        ROLE_PAYLOADS[role as keyof typeof ROLE_PAYLOADS],
      );
      const r = await render(<HealthcareSavingsCard {...props} />);
      const text = collectText(r);
      expect(text).toContain(HEADING);
      expect(text).toContain(SUPPORTING);
      expect(text).toContain('Total estimated healthcare savings');
      expect(text).toContain('Estimated equivalent hospital days');
      expect(text).toContain('Eligible prescriptions');
      expect(text).toContain(DISCLAIMER_START);
      expect(text).not.toMatch(/days avoided/i);
      expect(normalizeSpaces(byTestId(r, 'healthcare-savings-total')[0].props.children)).toBe(total);
      expect(byTestId(r, 'healthcare-savings-days')[0].props.children).toBe(days);
      expect(byTestId(r, 'healthcare-savings-prescriptions')[0].props.children).toBe(prescriptions);
      expect(text).toContain(latest);
    },
  );

  it('falls back to the eventCount alias for older backend payloads', () => {
    const props = mapDashboardImpactToCardProps(true, {
      cumulativeSavingsEuro: 730,
      cumulativeEligibleDays: 1,
      eventCount: 4,
    });
    expect(props.eligiblePrescriptions).toBe(4);
    expect(props.unavailable).toBe(false);
    expect(props.latestContributionEuro).toBeNull();
  });

  it('hides the latest contribution when it is not reliably available', async () => {
    const r = await render(
      <HealthcareSavingsCard savingsEuro={730} eligibleDays={1} eligiblePrescriptions={1} />,
    );
    expect(byTestId(r, 'healthcare-savings-latest')).toHaveLength(0);
  });
});

describe('HealthcareSavingsCard — states', () => {
  it('loading state', async () => {
    const r = await render(<HealthcareSavingsCard loading />);
    expect(byTestId(r, 'healthcare-savings-loading')).toHaveLength(1);
    expect(collectText(r)).toContain('Loading estimated savings...');
    expect(byTestId(r, 'healthcare-savings-content')).toHaveLength(0);
  });

  it('empty state when there are no eligible signed prescriptions', async () => {
    const r = await render(
      <HealthcareSavingsCard savingsEuro={0} eligibleDays={0} eligiblePrescriptions={0} />,
    );
    expect(byTestId(r, 'healthcare-savings-empty')).toHaveLength(1);
    expect(collectText(r)).toContain('No eligible signed prescriptions yet.');
    expect(collectText(r)).toContain(DISCLAIMER_START);
  });

  it('error state with a working retry', async () => {
    const onRetry = jest.fn();
    const r = await render(<HealthcareSavingsCard error="Network error" onRetry={onRetry} />);
    expect(byTestId(r, 'healthcare-savings-error')).toHaveLength(1);
    expect(collectText(r)).toContain('Unable to load estimated savings.');
    const retry = r.root.findAllByType(TouchableOpacity);
    expect(retry).toHaveLength(1);
    await act(async () => {
      retry[0].props.onPress();
    });
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('unavailable state when the backend marks the estimate unavailable or omits it', async () => {
    expect(mapDashboardImpactToCardProps(true, { available: false }).unavailable).toBe(true);
    expect(mapDashboardImpactToCardProps(true, undefined).unavailable).toBe(true);
    expect(mapDashboardImpactToCardProps(false, undefined).unavailable).toBe(false);
    const r = await render(<HealthcareSavingsCard unavailable />);
    expect(byTestId(r, 'healthcare-savings-unavailable')).toHaveLength(1);
    expect(collectText(r)).toContain('Estimated savings are currently unavailable.');
    expect(byTestId(r, 'healthcare-savings-total')).toHaveLength(0);
  });
});

describe('HealthcareSavingsCard — numbers', () => {
  it('sanitises invalid numeric values (no NaN / undefined / Infinity / negatives)', async () => {
    const r = await render(
      <HealthcareSavingsCard
        savingsEuro={Number.POSITIVE_INFINITY}
        eligibleDays={NaN}
        eligiblePrescriptions={-3}
        latestContributionEuro={-100}
      />,
    );
    const text = collectText(r);
    expect(text).not.toMatch(/NaN|undefined|Infinity|∞|-/);
    expect(byTestId(r, 'healthcare-savings-empty')).toHaveLength(1);
  });

  it('formats EUR safely', () => {
    expect(normalizeSpaces(formatEuro(10950))).toBe('€10 950');
    expect(normalizeSpaces(formatEuro(1234567.6))).toBe('€1 234 568');
    expect(formatEuro(0)).toBe('€0');
    expect(formatEuro(NaN)).toBe('€0');
    expect(formatEuro(-50)).toBe('€0');
    expect(formatEuro(null)).toBe('€0');
    expect(formatEuro(undefined)).toBe('€0');
    expect(formatEuro(Number.POSITIVE_INFINITY)).toBe('€0');
  });

  it('displays the cumulative net savings value it receives', async () => {
    const r = await render(
      <HealthcareSavingsCard savingsEuro={17 * 730} eligibleDays={17} eligiblePrescriptions={2} />,
    );
    expect(normalizeSpaces(byTestId(r, 'healthcare-savings-total')[0].props.children)).toBe('€12 410');
  });
});

describe('Home screen integration', () => {
  // Node built-ins via jest to keep the RN TypeScript config free of @types/node.
  const fs = jest.requireActual('fs');
  const path = jest.requireActual('path');
  const homeSource: string = fs.readFileSync(
    path.join(__dirname, '../src/screens/doctor/home/HomeScreen.tsx'),
    'utf8',
  );

  it('renders exactly one healthcare card and introduces no navigation', async () => {
    expect(homeSource.match(/<HealthcareSavingsCard\b/g)).toHaveLength(1);
    expect(homeSource).not.toMatch(/navigate\(\s*SCREENS\.HEALTHCARE_IMPACT/);
    // The card itself has no pressable surface outside the error retry.
    const r = await render(
      <HealthcareSavingsCard savingsEuro={730} eligibleDays={1} eligiblePrescriptions={1} />,
    );
    expect(r.root.findAllByType(TouchableOpacity)).toHaveLength(0);
  });

  it('keeps the existing dashboard overview request and response mapping', async () => {
    mockGet.mockResolvedValueOnce({
      status: true,
      code: 200,
      data: {
        data: {
          requestsOverview: { inProgressCount: 2, submittedCount: 1, returnedCount: 0 },
          actionRequired: { awaitingSignatureCount: 3 },
          patients: { totalPatients: 9 },
          healthcareImpact: ROLE_PAYLOADS.doctor,
        },
      },
    });
    const res = await dashboardApi.getDashboardOverview(20, 500);
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith('/doctor/dashboard/overview?recentLimit=20&recentProvidersLimit=500');
    expect(res.success).toBe(true);
    expect(res.data.actionRequired.awaitingSignatureCount).toBe(3);
    expect(res.data.patients.totalPatients).toBe(9);
    expect(res.data.healthcareImpact.cumulativeSavingsEuro).toBe(10950);
  });
});
