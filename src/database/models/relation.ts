/**
 * Type of a `@BelongsTo` property. Two models that import each other are a cycle under ESM, and the
 * decorator metadata for a bare class type reads that class before it exists. An alias emits `Object`.
 */
export type Relation<T> = T;
