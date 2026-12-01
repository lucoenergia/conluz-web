import type { Meta, StoryObj } from "@storybook/react-vite";
import { ScreenReaderTranscript } from "../../design-system/storyHelpers";
import { ResultStatus } from "./ResultStatus";

/**
 * ResultStatus is a visually hidden live region: it paints nothing. Each story
 * mounts the real region and shows a visible transcript of what it announces.
 */
const meta = {
  title: "Feedback/ResultStatus",
  component: ResultStatus,
  args: { count: 12, noun: { one: "comunidad", other: "comunidades" }, emptyMessage: "No se encontraron comunidades" },
} satisfies Meta<typeof ResultStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

const withTranscript = (text: string): Story["render"] =>
  function WithTranscript(args) {
    return (
      <>
        <ScreenReaderTranscript message={text} sx={{ maxWidth: 420 }} />
        <ResultStatus {...args} />
      </>
    );
  };

export const Loaded: Story = { tags: ["design-sync"], render: withTranscript("12 comunidades") };

export const Singular: Story = { tags: ["design-sync"], args: { count: 1 }, render: withTranscript("1 comunidad") };

export const Loading: Story = { tags: ["design-sync"], args: { isLoading: true, count: 0 }, render: withTranscript("Cargando…") };

export const Empty: Story = { tags: ["design-sync"], args: { count: 0 }, render: withTranscript("No se encontraron comunidades") };

export const WithPendingInvitations: Story = {
  tags: ["design-sync"],
  args: {
    count: 3,
    noun: { one: "administrador de plataforma", other: "administradores de plataforma" },
    also: { count: 1, noun: { one: "invitación pendiente", other: "invitaciones pendientes" } },
    emptyMessage: "No hay administradores de plataforma",
  },
  render: withTranscript("3 administradores de plataforma y 1 invitación pendiente"),
};
