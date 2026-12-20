import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { useForm } from "react-hook-form";
import { StyleSheet } from "react-native";

import { signInSchema, type SignInInput } from "@/api/auth";
import { describeError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { AuthIntro } from "@/auth/AuthIntro";
import { FormScreen } from "@/ui/FormScreen";
import { FormTextField } from "@/ui/FormTextField";
import { colors } from "@/ui/theme";
import { useSubmitOnce } from "@/ui/useSubmitOnce";

export default function SignInScreen() {
  const { signIn } = useAuth();
  const { control, formState, handleSubmit, setError } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const submit = useSubmitOnce(
    handleSubmit(async (input) => {
      try {
        await signIn(input);
      } catch (error) {
        setError("root", { message: describeError(error) });
      }
    }),
  );

  return (
    <FormScreen
      error={formState.errors.root?.message}
      footer={
        <Link href="/sign-up" replace style={styles.link}>
          New to TradeWork? Create an account
        </Link>
      }
      intro={<AuthIntro />}
      isSubmitting={formState.isSubmitting}
      onSubmit={submit}
      submitLabel="Sign in"
      title="Sign in"
    >
      <FormTextField
        autoCapitalize="none"
        autoComplete="email"
        control={control}
        inputMode="email"
        label="Email"
        name="email"
      />
      <FormTextField
        autoComplete="current-password"
        control={control}
        label="Password"
        name="password"
        onSubmitEditing={() => void submit()}
        secureTextEntry
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  link: { color: colors.primary, fontSize: 16 },
});
