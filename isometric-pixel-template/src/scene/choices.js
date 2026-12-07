// 这张表描述修帆所里互斥的画法。空白项目无需这些字段。
import catalog from './choices.json' with { type: 'json' };
export { catalog };

export function resolveChoices(authored, overrides = {}) {
  const result = { ...authored, ...overrides };
  for (const key of Object.keys(result))
    if (!Object.hasOwn(catalog, key)) throw new Error(`未知的创作选项 ${key}`);
  for (const [key, { options }] of Object.entries(catalog))
    if (!Object.hasOwn(options, result[key]))
      throw new Error(`${key} 需要选择 ${Object.keys(options).join(' / ')}`);
  return result;
}
