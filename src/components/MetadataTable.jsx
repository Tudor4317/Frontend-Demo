import cx from './cx';

/**
 * Renders a metadata object as a two-column key/value table.
 *
 * Values can be long and unbroken (CRS definitions, coordinate bounds, JSON
 * blobs), so the table uses a fixed layout and `overflow-wrap: anywhere` on
 * both columns to keep long tokens inside the card.
 */
export default function MetadataTable({ metadata, className }) {
  const entries = Object.entries(metadata || {});

  if (!entries.length) {
    return <p className="text-sm text-neutral-500">No metadata returned.</p>;
  }

  return (
    <div className={cx('w-full max-w-full min-w-0', className)}>
      <table className="w-full table-fixed border-collapse text-sm">
        <colgroup>
          <col className="w-[45%]" />
          <col className="w-[55%]" />
        </colgroup>
        <tbody>
          {entries.map(([key, value]) => {
            const displayValue =
              typeof value === 'object' && value !== null
                ? JSON.stringify(value)
                : String(value ?? '—');
            const numeric =
              typeof value === 'number' || /^-?\d+(\.\d+)?%?$/.test(displayValue);
            return (
              <tr
                key={key}
                className="border-b border-neutral-100 transition-colors last:border-0 hover:bg-neutral-50/70"
              >
                <th
                  scope="row"
                  className="py-2 pr-3 text-left align-top font-mono text-[12px] font-medium text-neutral-500 [overflow-wrap:anywhere]"
                >
                  {key}
                </th>
                <td
                  className={cx(
                    'py-2 pl-3 align-top text-[13px] font-medium text-neutral-800 [overflow-wrap:anywhere]',
                    numeric && 'text-right tabular-nums',
                  )}
                >
                  {displayValue}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
