import type { IconName } from '@/components/ui';
import type {
  BedStatus,
  ComplaintCategory,
  ComplaintStatus,
  DocKind,
  DocStatus,
  DueStatus,
  HandoverStatus,
  PaymentStatus,
  RoomType,
  SessionRole,
  StayStatus,
} from '@/data/types';
import type { Tone } from '@/theme';

type Meta = { label: string; tone: Tone };

export const bedStatusMeta: Record<BedStatus, Meta & { icon: IconName }> = {
  vacant: { label: 'Vacant', tone: 'success', icon: 'bed-outline' },
  reserved: { label: 'Reserved', tone: 'violet', icon: 'time-outline' },
  occupied: { label: 'Occupied', tone: 'info', icon: 'person' },
  notice: { label: 'On notice', tone: 'warning', icon: 'exit-outline' },
  blocked: { label: 'Blocked', tone: 'neutral', icon: 'construct-outline' },
};

export const dueStatusMeta: Record<DueStatus | 'clear', Meta> = {
  pending: { label: 'Pending', tone: 'neutral' },
  part: { label: 'Part-paid', tone: 'warning' },
  paid: { label: 'Paid', tone: 'success' },
  late: { label: 'Late', tone: 'danger' },
  waived: { label: 'Waived', tone: 'neutral' },
  clear: { label: 'All paid', tone: 'success' },
};

export const stayStatusMeta: Record<StayStatus, Meta> = {
  reserved: { label: 'Arriving', tone: 'violet' },
  active: { label: 'Active', tone: 'success' },
  notice: { label: 'On notice', tone: 'warning' },
  closed: { label: 'Moved out', tone: 'neutral' },
};

export const paymentStatusMeta: Record<PaymentStatus, Meta> = {
  submitted: { label: 'To confirm', tone: 'warning' },
  confirmed: { label: 'Confirmed', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

export const handoverStatusMeta: Record<HandoverStatus, Meta> = {
  recorded: { label: 'Waiting for owner', tone: 'warning' },
  confirmed: { label: 'Confirmed', tone: 'success' },
  disputed: { label: 'Disputed', tone: 'danger' },
};

export const complaintStatusMeta: Record<ComplaintStatus, Meta> = {
  open: { label: 'Open', tone: 'danger' },
  in_progress: { label: 'In progress', tone: 'warning' },
  resolved: { label: 'Resolved', tone: 'success' },
};

export const complaintCategoryMeta: Record<ComplaintCategory, { label: string; icon: IconName }> = {
  electrical: { label: 'Electrical', icon: 'flash-outline' },
  plumbing: { label: 'Plumbing', icon: 'water-outline' },
  cleaning: { label: 'Cleaning', icon: 'sparkles-outline' },
  wifi: { label: 'Wi-Fi', icon: 'wifi-outline' },
  furniture: { label: 'Furniture', icon: 'bed-outline' },
  food: { label: 'Food', icon: 'restaurant-outline' },
  other: { label: 'Other', icon: 'ellipsis-horizontal-circle-outline' },
};

export const docKindMeta: Record<DocKind, { label: string; icon: IconName }> = {
  id: { label: 'ID proof', icon: 'card-outline' },
  photo: { label: 'Photo', icon: 'person-circle-outline' },
  agreement: { label: 'Signed agreement', icon: 'document-text-outline' },
  police: { label: 'Police verification', icon: 'shield-checkmark-outline' },
};

export const docStatusMeta: Record<DocStatus, Meta> = {
  missing: { label: 'Missing', tone: 'danger' },
  uploaded: { label: 'Uploaded', tone: 'info' },
  verified: { label: 'Verified', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

export const roleLabel: Record<SessionRole, string> = { owner: 'Owner', manager: 'Manager', tenant: 'Tenant' };

export const roomTypeLabel: Record<RoomType, string> = { single: 'Single', double: 'Double sharing', triple: 'Triple sharing' };

export function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export const firstName = (name: string) => name.split(' ')[0];
