import { loadFont as loadNunito } from '@remotion/google-fonts/Nunito';
import { loadFont as loadPlusJakarta } from '@remotion/google-fonts/PlusJakartaSans';

const nunito = loadNunito('normal', {
  weights: ['700', '800', '900'],
  subsets: ['latin'],
});

const plusJakarta = loadPlusJakarta('normal', {
  weights: ['500', '600', '700'],
  subsets: ['latin'],
});

export const FONTS = {
  display: `${nunito.fontFamily}, sans-serif`,
  body: `${plusJakarta.fontFamily}, sans-serif`,
};

export const COLORS = {
  emeraldBrand: '#58CC02',
  emeraldDepth: '#46A500',
  emeraldText: '#2B6C00',
  skyBrand: '#1CB0F6',
  skyDepth: '#007FB4',
  skyText: '#006590',
  skyContainer: '#E5F2FF',
  amberBrand: '#FFC800',
  amberDepth: '#D3A500',
  amberText: '#755B00',
  amberContainer: '#FFEFD0',
  sageTint: '#E8F5E9',
  sageGreen: '#4CAF50',
  sageText: '#005313',
  surface: '#FFFFFF',
  surfaceContainer: '#F7F7F7',
  onSurface: '#1A1C1C',
  onSurfaceVariant: '#454747',
  outlineVariant: '#E2E2E2',
  softBg: '#F4FAF5',
};

export const VIDEO_FPS = 60;
export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const TOTAL_FRAMES = 3600; // 60 seconds @ 60fps
