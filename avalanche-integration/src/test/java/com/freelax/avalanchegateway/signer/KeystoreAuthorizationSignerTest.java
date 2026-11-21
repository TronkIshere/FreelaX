package com.freelax.avalanchegateway.signer;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.freelax.avalanchegateway.applicationException.EnvironmentGuardException;
import com.freelax.avalanchegateway.env.AvalancheEnvironment;
import java.math.BigInteger;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.web3j.crypto.ECKeyPair;
import org.web3j.crypto.Hash;
import org.web3j.crypto.Keys;
import org.web3j.crypto.Sign;
import org.web3j.crypto.WalletUtils;

/** Owner decision 2026-11-22: the Fuji AUTHORIZATION signer from a keystore; a throwaway test key is generated here only. */
class KeystoreAuthorizationSignerTest {

    @Test
    void loadsOnlyOnFujiSignsRecoverablyAndHoldsNoOtherRole(@TempDir Path dir) throws Exception {
        ECKeyPair pair = Keys.createEcKeyPair();
        String file = WalletUtils.generateWalletFile("pw", pair, dir.toFile(), false); // light scrypt, test only
        String path = dir.resolve(file).toString();

        SignerRegistry registry = KeystoreAuthorizationSigner.registry(AvalancheEnvironment.AVALANCHE_FUJI, 43113, path, "pw");
        Signer signer = registry.get(SignerRole.AUTHORIZATION);
        assertEquals(Keys.toChecksumAddress(Keys.getAddress(pair.getPublicKey())), signer.address());
        assertEquals(1, registry.addresses().size(), "the authorization role only");
        assertThrows(IllegalArgumentException.class, () -> registry.get(SignerRole.RELAYER));
        assertFalse(signer.toString().contains(pair.getPrivateKey().toString(16)));

        byte[] digest = Hash.sha3("terms".getBytes());
        Signature s = signer.sign(digest);
        BigInteger recovered = Sign.signedMessageHashToKey(digest, new Sign.SignatureData((byte) s.v(), s.r(), s.s()));
        assertEquals(pair.getPublicKey(), recovered);
    }

    @Test
    void refusesOtherEnvironmentsChainsAndABadPassword(@TempDir Path dir) throws Exception {
        String path = dir.resolve(WalletUtils.generateLightNewWalletFile("pw", dir.toFile())).toString();
        assertThrows(EnvironmentGuardException.class,
                () -> KeystoreAuthorizationSigner.registry(AvalancheEnvironment.LOCAL_SIMULATION, 31337, path, "pw"));
        assertThrows(EnvironmentGuardException.class,
                () -> KeystoreAuthorizationSigner.registry(AvalancheEnvironment.AVALANCHE_FUJI, 43114, path, "pw"));
        assertThrows(EnvironmentGuardException.class,
                () -> KeystoreAuthorizationSigner.registry(AvalancheEnvironment.AVALANCHE_FUJI, 43113, path, "wrong"));
        assertThrows(EnvironmentGuardException.class,
                () -> KeystoreAuthorizationSigner.registry(AvalancheEnvironment.AVALANCHE_FUJI, 43113, "", "pw"));
    }
}
