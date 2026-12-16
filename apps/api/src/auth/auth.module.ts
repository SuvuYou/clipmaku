import { Module } from "@nestjs/common";
import { FIREBASE_AUTH, firebaseAuthProvider } from "./firebase-auth.provider";
import { RevocationCache } from "./revocation-cache";
import { UsersModule } from "../users/users.module";

@Module({
  imports: [UsersModule],
  providers: [firebaseAuthProvider, RevocationCache],
  exports: [RevocationCache, FIREBASE_AUTH],
})
export class AuthModule {}
