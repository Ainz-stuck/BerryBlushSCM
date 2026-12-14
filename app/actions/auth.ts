"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireEmail, requireText } from "@/lib/validation";

export interface AuthActionResult {
  error?: string;
  message?: string;
}

export async function signInAction(
  _prevState: AuthActionResult,
  formData: FormData
): Promise<AuthActionResult> {
  try {
    const email = requireEmail(formData.get("email"), "Email");
    const password = requireText(formData.get("password"), "Password");

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { error: error.message };
    }

    if (data.user) {
      const { data: profile } = await supabase
        .from("users")
        .select("status")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profile?.status === "Inactive") {
        await supabase.auth.signOut();
        return { error: "This account is inactive. Contact a System Administrator." };
      }

      await supabase.rpc("touch_last_login");
    }
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Unable to sign in.",
    };
  }

  revalidatePath("/");
  redirect("/");
}

export async function signUpCustomerAction(
  _prevState: AuthActionResult,
  formData: FormData
): Promise<AuthActionResult> {
  let shouldRedirect = false;

  try {
    const fullName = requireText(formData.get("fullName"), "Full name");
    const email = requireEmail(formData.get("email"), "Email");
    const password = requireText(formData.get("password"), "Password");
    if (password.length < 8) {
      return { error: "Password must be at least 8 characters." };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    });

    if (error) {
      return { error: error.message };
    }

    if (data.session) {
      shouldRedirect = true;
    } else {
      return {
        message:
          "Account created. Check your inbox if email confirmation is enabled, or sign in below.",
      };
    }
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Unable to register.",
    };
  }

  if (shouldRedirect) {
    revalidatePath("/");
    redirect("/");
  }

  return {};
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/");
  redirect("/login");
}
