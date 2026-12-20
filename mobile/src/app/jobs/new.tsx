import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link, router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet } from "react-native";

import { describeError } from "@/api/client";
import { postJob, postJobSchema, type PostJobInput } from "@/api/jobs";
import { queryClient } from "@/api/queryClient";
import { useIdempotencyKey } from "@/api/useIdempotencyKey";
import { useAccessToken } from "@/auth/AuthContext";
import { jobsKey } from "@/jobs/queries";
import { TradePicker } from "@/jobs/TradePicker";
import { FormScreen } from "@/ui/FormScreen";
import { FormTextField } from "@/ui/FormTextField";
import { colors } from "@/ui/theme";
import { useSubmitOnce } from "@/ui/useSubmitOnce";

export default function PostJobScreen() {
  const accessToken = useAccessToken();
  const getIdempotencyKey = useIdempotencyKey();
  const { control, formState, handleSubmit, setError } = useForm<PostJobInput>({
    resolver: zodResolver(postJobSchema),
    defaultValues: {
      title: "",
      description: "",
      budgetMin: "",
      budgetMax: "",
      zip: "",
    },
  });

  const { mutateAsync } = useMutation({
    mutationFn: (input: PostJobInput) =>
      postJob(accessToken, input, getIdempotencyKey),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: jobsKey });
    },
  });

  const submit = useSubmitOnce(
    handleSubmit(async (input) => {
      await mutateAsync(input, {
        onSuccess: (job) => {
          router.replace({ pathname: "/jobs/[id]", params: { id: job.id } });
        },
        onError: (error) => {
          setError("root", { message: describeError(error) });
        },
      }).catch(() => undefined);
    }),
  );

  return (
    <FormScreen
      error={formState.errors.root?.message}
      footer={
        <Link dismissTo href="/" style={styles.link}>
          Cancel
        </Link>
      }
      isSubmitting={formState.isSubmitting}
      onSubmit={submit}
      submitLabel="Post job"
      title="Post a job"
    >
      <Controller
        control={control}
        name="tradeId"
        render={({ field, fieldState }) => (
          <TradePicker
            error={fieldState.error?.message}
            onChange={field.onChange}
            value={field.value}
          />
        )}
      />
      <FormTextField control={control} label="Title" name="title" />
      <FormTextField
        control={control}
        label="Description"
        multiline
        name="description"
      />
      <FormTextField
        control={control}
        inputMode="numeric"
        hint="A rough guess is fine."
        label="Minimum budget ($)"
        name="budgetMin"
      />
      <FormTextField
        control={control}
        inputMode="numeric"
        label="Maximum budget ($)"
        name="budgetMax"
      />
      <FormTextField
        autoComplete="postal-code"
        control={control}
        inputMode="numeric"
        label="ZIP code"
        name="zip"
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  link: { color: colors.primary, fontSize: 16 },
});
