import { requireUnauth } from "@/modules/auth/actions";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from "@/components/ui/card";
import { SignUpForm } from "@/modules/auth/components/sign-up-form";

export const instant = false;

export default async function SignInPage() {
    await requireUnauth();

    return (
        <Card>
            <CardHeader>
                <CardTitle>Create an account</CardTitle>
                <CardDescription>Get started with supportly</CardDescription>
            </CardHeader>
            <CardContent>
                <SignUpForm />
            </CardContent>
        </Card>
    )
}