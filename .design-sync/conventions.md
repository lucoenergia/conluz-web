# Conluz Web — how to build with it

Conluz is the web app of Spanish renewable-energy communities: supplies (puntos de suministro),
plants, sharing agreements (acuerdos de reparto) and their coefficients. UI copy is **Spanish**:
numbers use a decimal comma (`182,4 kWh`, `45,6 kW`, `62 %`); supplies have CUPS codes like
`ES0000460110000134AN0F` (in designs, keep the distributor code `0000`, which no distributor holds,
so a mock-up never shows a real supply's code).

## Setup: always wrap in `ConluzProvider`

Styling is MUI (CSS-in-JS) driven by the Conluz theme. Without the provider everything renders
in MUI defaults, and components with links or confirmation dialogs throw.

```jsx
const { ConluzProvider } = window.ConluzWeb;
<ConluzProvider>{/* the whole screen */}</ConluzProvider>
```

It supplies the theme (palette, Inter type scale, Spanish locale), the date-picker locale, an
in-memory router (`initialPath` prop picks the current route; links don't navigate away) and the
community context the dialogs read. There is no signed-in user, so community-scoped dialogs say
"la comunidad activa".

## Styling idiom: MUI `sx` + Conluz tokens — no CSS classes

- **Layout and primitives come from `ConluzWeb.Mui`** (`Mui.Box`, `Mui.Stack`, `Mui.Grid`,
  `Mui.Typography`, `Mui.Button`, `Mui.Chip`, `Mui.Avatar`, `Mui.Paper`, `Mui.TextField`,
  `Mui.Table…`, `Mui.Alert`, `Mui.Divider`…). Never import your own MUI: only this instance shares
  the Conluz theme.
- **Each component card shows the component's Storybook stories**, rendered as the app's own
  Storybook renders them; copy a card's usage, not its scaffolding (a "Lector de pantalla" transcript
  beside a live region, or a narrow frame around the mobile rows, belongs to the story).
- **Icons come from `ConluzWeb.Icons`** — Material icons by name: `Icons.Bolt`, `Icons.SolarPower`,
  `Icons.LocationOn`, `Icons.MoreVert`, `Icons.EditOutlined`, `Icons.DeleteOutline`, `Icons.History`…
- **Colours**: theme shorthands in `sx` (`color: "primary.main"`, `bgcolor: "background.default"`,
  `color: "text.secondary"`, `"error.main"`) or the exported `colors` token object:
  `colors.brand.main` (#5267cd) / `.dark` / `.surface`, `colors.success|error|warning|info.main`
  / `.surface`, `colors.text.primary|secondary|body|subtle`, `colors.background.default|paper|surface`,
  `colors.border.light`, `colors.accent.violet` (a plant's own supply) / `.blue` (consumption).
  Rules: `main` is the only role safe as text; `vivid` and `colors.brand.light` are decorative only;
  put tinted backgrounds on `*.surface`, never an alpha overlay under text.
- **Energy concepts** keep one colour each, from the exported `ENERGY_COLORS`: `.assigned` (energy
  assigned to a member, sunlight gold, only ever a mark, never text), `.community` (community energy
  they used), `.grid` (bought from the grid), `.exported` (assigned but went to the grid),
  `.consumption`; savings in euros are `SAVINGS_COLOR`. Mark them with `Swatch`, and legends with
  `LegendEntry` inside a `<ul>`.
- **Other tokens**: `radii.small|default|large` (4/8/12px), `shadows.soft|medium|dataCard|dropdown`,
  `fontSizes.xs…xl` (12–16px), `fontFamilies.mono` (identifiers such as a CUPS), shared `sxStyles` (`pageRoot`, the
  full-width root of every page, never width-capped; `pageContainer`, `softPanel`, `flexRowCenter`, `touchTarget`).

## Patterns the app always follows

- Lists: a `ResponsiveRecordList` panel holding a `ListTable` (from a 1024px viewport) and a
  `RecordList` (below it), with `ListPagination` in its footer above 25 rows. Both layouts take the
  same `rowActions` ({ label, onClick, has }); row actions live **only** in the kebab menu, and the
  table draws its actions column only while some row has actions. No row hover; only the title (the
  table's `title` column) may link: to a detail page, or to the record's row elsewhere on the page
  (`getRowId`). The one inline control a row may carry is a selection checkbox in the leading slot
  (`ListTable`'s `selection`, `RecordListItem.selection`), named "Seleccionar <nombre>", with a
  tri-state "select all"; the actions on the selection sit outside the rows.
- Any action that changes data opens a confirmation dialog (`ConfirmationModal`,
  `DeleteConfirmationModal`, `SupplyStatusOverlay`, …); once the write succeeds the dialog closes
  and a success toast confirms it.
  While the confirmed write is in flight the dialog shows its pending state (`inFlight`): "Cancelar"
  disabled, the confirm button's spinner (`confirmPending`).
- Pages open with `DetailHeader` / `SupplyDetailHeader` / `PlantDetailHeader` and `BreadCrumb`;
  empty, loading and error states use `EmptyState`, the `Loading*` skeletons and `LoadErrorAlert`.
- An ordinary state of the data (an incomplete month, nothing published yet, a plant's own supply)
  is a `NeutralNotice`: grey, never an alert colour, because nothing went wrong.
- Energy screens: `PeriodHeader` names the period, `PeriodUsageCard` and `PeriodTotals` show its
  figures, `DetailSection` is the white card each block sits in, and `SupplySelector` picks the supply.
  `PeriodSelector` picks the period from a page's presets (`LATEST`, `YEAR`, `LAST_12` for monthly
  data; `LAST_7`, `LAST_30`, `DAY_YEAR` for a plant's daily data); `resolvePeriod` turns an anchor and
  a selection into the period `PeriodHeader` shows. `Evolution` is the evolution card's body: build its
  `view` with `toConsumptionSeriesView(period, { kind, buckets })` and pass `CONSUMPTION_LOOK` and
  `CONSUMPTION_EVOLUTION_COPY`. From `sm` up it draws charts; below, rows. Never draw a bar chart on a
  phone.
- Forms in an overlay: `SupplyFormFields` and `PlantFormFields` are the field sets (start from
  `EMPTY_SUPPLY_FIELD_VALUES` / `EMPTY_PLANT_FIELD_VALUES`, or `plantFieldValuesOf(plant)`), and
  `SharingAgreementFormDialog` is the sharing agreement's create and edit dialog.
- A guide, an explanation or a confirmation is a `Notice` (a note; the result of an action is also
  announced through an `ActionStatus` mounted before it), never a `Mui.Alert`: an `Alert` is announced as urgent, so it is kept for errors and
  warnings the user must act on now.
- A value shown in a form that can never be edited there (a name or ID set elsewhere, a supply's
  owner) is a `ReadOnlyField`: a filled field with its label inside, no outline or underline, a
  grey fill that holds on hover and focus, full-contrast value, no caret, still focusable, with the
  reason as its helper text when the screen gives one. Never a `Mui.TextField` with `disabled`, and
  never for inputs that are read-only only while a save is in flight: those keep the editable look.
- Components that take API records (`PlantDetailHeader`, the coefficient
  rows…) need realistic objects: their shapes are in `guidelines/data-shapes.md`.
  `selectSharingAgreementNextStep` / `selectSharingAgreementLifecycleView` derive the
  `SharingAgreementNextStepBanner` / `SharingAgreementLifecycleSpine` view as the app does.

## Where the truth lives

`guidelines/DESIGN.md` (visual language and principles), `guidelines/theme-tokens.md` (every token
and its role), `guidelines/data-shapes.md`, and each `components/<group>/<Name>/<Name>.prompt.md`.

## Example

```jsx
const { ConluzProvider, Mui, Icons, RecordList } = window.ConluzWeb;

<ConluzProvider initialPath="/supply-points">
  <Mui.Box sx={{ p: 3, bgcolor: "background.default" }}>
    <Mui.Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
      <Mui.Typography variant="h5" sx={{ fontWeight: 600 }}>Puntos de suministro</Mui.Typography>
      <Mui.Button variant="contained" startIcon={<Icons.Add />}>Añadir punto</Mui.Button>
    </Mui.Stack>
    <RecordList
      label="Puntos de suministro"
      rowActions={{ label: (item) => `Más acciones para ${item.title}`, onClick: () => {} }}
      items={[
        {
          id: "s1",
          title: "Casa de Lucía",
          status: <Mui.Chip label="Activo" color="success" size="small" />,
          fields: [
            { label: "CUPS", value: "ES0000460110000134AN0F" },
            { label: "Dirección", value: "Calle del Sol 14, 46900 Torrent, Valencia" },
          ],
        },
      ]}
    />
  </Mui.Box>
</ConluzProvider>
```
