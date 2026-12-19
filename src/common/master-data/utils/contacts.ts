import type { ModelStatic, Transaction } from 'sequelize';
import type { Model } from 'sequelize-typescript';
import type { PhoneInput } from '../schemas/master.schemas.js';
import { normalizeDefaults } from './defaults.js';

type PhoneModel = ModelStatic<Model>;

/** Replaces a parent's whole phone list. The old rows go first so the one-default index never clashes. */
export async function replacePhones(
  phones: PhoneModel,
  parentKey: 'customerId' | 'travelerId',
  parentId: string,
  tenantId: string,
  input: readonly PhoneInput[],
  tx: Transaction,
): Promise<void> {
  const rows = normalizeDefaults(input);
  await phones.destroy({ where: { [parentKey]: parentId, tenantId }, transaction: tx });
  if (rows.length === 0) return;
  await phones.bulkCreate(rows.map((p) => ({ ...p, [parentKey]: parentId, tenantId })) as never[], {
    transaction: tx,
  });
}

export interface PhoneView {
  id: string;
  number: string;
  label: string | null;
  isWhatsapp: boolean;
  isDefault: boolean;
}

export const toPhoneView = (p: {
  id: string;
  number: string;
  label: string | null;
  isWhatsapp: boolean;
  isDefault: boolean;
}): PhoneView => ({
  id: p.id,
  number: p.number,
  label: p.label,
  isWhatsapp: p.isWhatsapp,
  isDefault: p.isDefault,
});

/** Default first, then oldest first: the order every screen shows. */
export const byDefaultThenCreated = <T extends { isDefault: boolean; createdAt?: Date }>(
  a: T,
  b: T,
) =>
  Number(b.isDefault) - Number(a.isDefault) ||
  (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0);
