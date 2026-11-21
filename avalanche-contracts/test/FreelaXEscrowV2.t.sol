// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {StdInvariant} from "forge-std/StdInvariant.sol";
import {FreelaXEscrowV2} from "../src/FreelaXEscrowV2.sol";
import {IFreelaXEscrowV2} from "../src/interfaces/IFreelaXEscrowV2.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";

/// Owner decision R14 (2026-11-22): termsHash (item 1), dispute deadline with a fallback arbiter (item 2, option A) and
/// fundWithPermit with an optional relayer (item 4). The v1 rules carried over unchanged are covered by the v1 suites.
abstract contract BaseV2 is Test {
    uint256 internal constant T0 = 1_700_000_000;
    uint256 internal constant AUTH_KEY = 0xA11CE;
    bytes32 internal constant ID = keccak256("escrow-v2");
    bytes32 internal constant TERMS = keccak256("canonical terms v2");
    uint256 internal constant AMOUNT = 100e6;

    MockUSDC internal usdc;
    FreelaXEscrowV2 internal escrow;
    address internal authSigner = vm.addr(AUTH_KEY);
    address internal admin = makeAddr("admin");
    address internal arbiter = makeAddr("arbiter");
    address internal fallbackArbiter = makeAddr("fallbackArbiter");
    address internal pauser = makeAddr("pauser");
    address internal client;
    uint256 internal clientKey;
    address internal freelancer;
    uint256 internal freelancerKey;
    address internal relayer = makeAddr("relayer");

    function setUp() public virtual {
        vm.warp(T0);
        (client, clientKey) = makeAddrAndKey("client");
        (freelancer, freelancerKey) = makeAddrAndKey("freelancer");
        usdc = new MockUSDC();
        escrow = new FreelaXEscrowV2(admin, usdc, arbiter, fallbackArbiter);
        vm.startPrank(admin);
        escrow.grantRole(escrow.AUTH_SIGNER_ROLE(), authSigner);
        escrow.grantRole(escrow.PAUSER_ROLE(), pauser);
        vm.stopPrank();
        usdc.mint(client, 100_000e6);
    }

    function terms(bytes32 id, bytes32 termsHash) internal view returns (IFreelaXEscrowV2.FundTerms memory) {
        return IFreelaXEscrowV2.FundTerms({
            escrowId: id,
            client: client,
            freelancer: freelancer,
            token: address(usdc),
            amount: AMOUNT,
            fundingExpiresAt: uint64(T0 + 1 hours),
            deliveryDueAt: uint64(T0 + 7 days),
            reviewWindowHours: 72,
            maxRevisions: 2,
            highValueGrace: false,
            arbiter: arbiter,
            fallbackArbiter: fallbackArbiter,
            termsHash: termsHash
        });
    }

    function sig(uint256 key, bytes32 digest) internal pure returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(key, digest);
        return abi.encodePacked(r, s, v);
    }

    function permitFor(uint256 value, uint256 deadline) internal view returns (IFreelaXEscrowV2.Permit memory p) {
        bytes32 structHash = keccak256(
            abi.encode(
                keccak256("Permit(address owner,address spender,uint256 value,uint256 nonce,uint256 deadline)"),
                client,
                address(escrow),
                value,
                usdc.nonces(client),
                deadline
            )
        );
        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", usdc.DOMAIN_SEPARATOR(), structHash));
        (p.v, p.r, p.s) = vm.sign(clientKey, digest);
        p.deadline = deadline;
    }

    function fundApproved(bytes32 id) internal returns (IFreelaXEscrowV2.FundTerms memory t) {
        t = terms(id, TERMS);
        uint64 deadline = uint64(block.timestamp + 1 hours);
        bytes memory auth = sig(AUTH_KEY, escrow.fundDigest(t, 0, deadline));
        vm.startPrank(client);
        usdc.approve(address(escrow), AMOUNT);
        escrow.fund(t, deadline, auth);
        vm.stopPrank();
    }

    function submitWork(bytes32 id) internal {
        IFreelaXEscrowV2.Escrow memory e = escrow.getEscrow(id);
        uint64 deadline = uint64(block.timestamp + 1 hours);
        bytes32 evidence = keccak256("evidence");
        bytes memory auth = sig(AUTH_KEY, escrow.submitDigest(id, evidence, e.submissionCount, e.authNonce, deadline));
        vm.prank(freelancer);
        escrow.submit(id, evidence, deadline, auth);
    }

    function disputed(bytes32 id) internal {
        fundApproved(id);
        submitWork(id);
        vm.prank(client);
        escrow.openDispute(id, keccak256("reason"));
    }
}

contract FreelaXEscrowV2Test is BaseV2 {
    // ---- item 1: termsHash ----

    function test_fundAnchorsTheTermsHash() public {
        IFreelaXEscrowV2.FundTerms memory t = terms(ID, TERMS);
        uint64 deadline = uint64(T0 + 1 hours);
        bytes memory auth = sig(AUTH_KEY, escrow.fundDigest(t, 0, deadline));
        vm.startPrank(client);
        usdc.approve(address(escrow), AMOUNT);
        vm.expectEmit(true, false, false, true, address(escrow));
        emit IFreelaXEscrowV2.TermsAnchored(ID, TERMS, fallbackArbiter);
        escrow.fund(t, deadline, auth);
        vm.stopPrank();
        IFreelaXEscrowV2.Escrow memory e = escrow.getEscrow(ID);
        assertEq(e.termsHash, TERMS);
        assertEq(e.fallbackArbiter, fallbackArbiter);
        assertEq(uint8(e.status), uint8(IFreelaXEscrowV2.Status.Funded));
    }

    function test_zeroTermsHashIsRefused() public {
        IFreelaXEscrowV2.FundTerms memory t = terms(ID, bytes32(0));
        uint64 deadline = uint64(T0 + 1 hours);
        bytes memory auth = sig(AUTH_KEY, escrow.fundDigest(t, 0, deadline));
        vm.startPrank(client);
        usdc.approve(address(escrow), AMOUNT);
        vm.expectRevert(IFreelaXEscrowV2.ZeroHash.selector);
        escrow.fund(t, deadline, auth);
        vm.stopPrank();
    }

    function test_anAuthorizationForOtherTermsIsRefused() public {
        uint64 deadline = uint64(T0 + 1 hours);
        bytes memory auth = sig(AUTH_KEY, escrow.fundDigest(terms(ID, keccak256("other terms")), 0, deadline));
        vm.startPrank(client);
        usdc.approve(address(escrow), AMOUNT);
        vm.expectRevert(IFreelaXEscrowV2.InvalidAuthorization.selector);
        escrow.fund(terms(ID, TERMS), deadline, auth);
        vm.stopPrank();
    }

    function test_aV1StyleDomainIsNotAccepted() public view {
        // the v2 domain version is "2": a digest computed for v1 (version "1") never equals a v2 digest
        assertTrue(escrow.domainSeparator() != keccak256(abi.encode(
            keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
            keccak256("FreelaXEscrow"), keccak256("1"), block.chainid, address(escrow))));
    }

    // ---- item 2: dispute deadline and fallback arbiter ----

    function test_disputeSetsADeadline() public {
        disputed(ID);
        assertEq(escrow.getEscrow(ID).disputeDueAt, uint64(block.timestamp) + escrow.DISPUTE_WINDOW());
    }

    function test_fallbackArbiterCannotDecideBeforeTheDeadline() public {
        disputed(ID);
        vm.warp(escrow.getEscrow(ID).disputeDueAt);
        vm.prank(fallbackArbiter);
        vm.expectRevert(IFreelaXEscrowV2.NotArbiter.selector);
        escrow.resolveDispute(ID, true, keccak256("d"));
    }

    function test_fallbackArbiterDecidesAfterTheDeadlineEvenWhilePaused() public {
        disputed(ID);
        vm.prank(pauser);
        escrow.pause();
        vm.warp(escrow.getEscrow(ID).disputeDueAt + 1);
        vm.prank(fallbackArbiter);
        escrow.resolveDispute(ID, false, keccak256("d"));
        assertEq(uint8(escrow.getEscrow(ID).status), uint8(IFreelaXEscrowV2.Status.Refunded));
        assertEq(usdc.balanceOf(client), 100_000e6);
        assertEq(escrow.totalOpenAmount(), 0);
    }

    function test_primaryArbiterKeepsAuthorityAfterTheDeadline() public {
        disputed(ID);
        vm.warp(escrow.getEscrow(ID).disputeDueAt + 30 days);
        vm.prank(arbiter);
        escrow.resolveDispute(ID, true, keccak256("d"));
        assertEq(usdc.balanceOf(freelancer), AMOUNT);
    }

    function test_strangersAndPartiesNeverResolve() public {
        disputed(ID);
        vm.warp(escrow.getEscrow(ID).disputeDueAt + 1);
        address[3] memory who = [client, freelancer, admin];
        for (uint256 i = 0; i < who.length; i++) {
            vm.prank(who[i]);
            vm.expectRevert(IFreelaXEscrowV2.NotArbiter.selector);
            escrow.resolveDispute(ID, true, keccak256("d"));
        }
    }

    function test_fallbackSnapshotSurvivesAChangeOfTheDefault() public {
        disputed(ID);
        address next = makeAddr("nextFallback");
        vm.prank(admin);
        escrow.setDefaultFallbackArbiter(next);
        vm.warp(escrow.getEscrow(ID).disputeDueAt + 1);
        vm.prank(next);
        vm.expectRevert(IFreelaXEscrowV2.NotArbiter.selector);
        escrow.resolveDispute(ID, true, keccak256("d"));
        vm.prank(fallbackArbiter);
        escrow.resolveDispute(ID, true, keccak256("d"));
    }

    function test_termsMustNameTheCurrentDistinctFallback() public {
        IFreelaXEscrowV2.FundTerms memory t = terms(ID, TERMS);
        t.fallbackArbiter = arbiter;
        uint64 deadline = uint64(T0 + 1 hours);
        bytes memory auth = sig(AUTH_KEY, escrow.fundDigest(t, 0, deadline));
        vm.startPrank(client);
        usdc.approve(address(escrow), AMOUNT);
        vm.expectRevert(IFreelaXEscrowV2.BadArbiter.selector);
        escrow.fund(t, deadline, auth);
        vm.stopPrank();
        vm.expectRevert(IFreelaXEscrowV2.BadArbiter.selector);
        new FreelaXEscrowV2(admin, usdc, arbiter, arbiter);
    }

    // ---- item 4: fundWithPermit ----

    function test_clientFundsWithOnePermitAndNoApproval() public {
        IFreelaXEscrowV2.FundTerms memory t = terms(ID, TERMS);
        uint64 deadline = uint64(T0 + 1 hours);
        bytes memory auth = sig(AUTH_KEY, escrow.fundDigest(t, 0, deadline));
        IFreelaXEscrowV2.Permit memory p = permitFor(AMOUNT, T0 + 1 hours);
        vm.prank(client);
        escrow.fundWithPermit(t, deadline, auth, "", p);
        assertEq(usdc.balanceOf(address(escrow)), AMOUNT);
        assertEq(usdc.allowance(client, address(escrow)), 0);
    }

    function test_aRelayerFundsWithTheClientSignature() public {
        IFreelaXEscrowV2.FundTerms memory t = terms(ID, TERMS);
        uint64 deadline = uint64(T0 + 1 hours);
        bytes32 digest = escrow.fundDigest(t, 0, deadline);
        IFreelaXEscrowV2.Permit memory p = permitFor(AMOUNT, T0 + 1 hours);
        vm.prank(relayer);
        escrow.fundWithPermit(t, deadline, sig(AUTH_KEY, digest), sig(clientKey, digest), p);
        assertEq(escrow.getEscrow(ID).client, client);
        assertEq(usdc.balanceOf(relayer), 0, "the relayer never receives funds");
    }

    function test_aRelayerCannotFundWithoutOrWithAForgedClientSignature() public {
        IFreelaXEscrowV2.FundTerms memory t = terms(ID, TERMS);
        uint64 deadline = uint64(T0 + 1 hours);
        bytes32 digest = escrow.fundDigest(t, 0, deadline);
        IFreelaXEscrowV2.Permit memory p = permitFor(AMOUNT, T0 + 1 hours);
        vm.startPrank(relayer);
        vm.expectRevert(IFreelaXEscrowV2.InvalidAuthorization.selector);
        escrow.fundWithPermit(t, deadline, sig(AUTH_KEY, digest), "", p);
        vm.expectRevert(IFreelaXEscrowV2.InvalidAuthorization.selector);
        escrow.fundWithPermit(t, deadline, sig(AUTH_KEY, digest), sig(freelancerKey, digest), p);
        // the client signed different terms: the relayer cannot reuse that signature for these
        bytes32 otherDigest = escrow.fundDigest(terms(ID, keccak256("other")), 0, deadline);
        vm.expectRevert(IFreelaXEscrowV2.InvalidAuthorization.selector);
        escrow.fundWithPermit(t, deadline, sig(AUTH_KEY, digest), sig(clientKey, otherDigest), p);
        vm.stopPrank();
    }

    function test_aFrontRunPermitDoesNotBreakFunding() public {
        IFreelaXEscrowV2.FundTerms memory t = terms(ID, TERMS);
        uint64 deadline = uint64(T0 + 1 hours);
        bytes memory auth = sig(AUTH_KEY, escrow.fundDigest(t, 0, deadline));
        IFreelaXEscrowV2.Permit memory p = permitFor(AMOUNT, T0 + 1 hours);
        vm.prank(makeAddr("frontRunner"));
        usdc.permit(client, address(escrow), AMOUNT, p.deadline, p.v, p.r, p.s);
        vm.prank(client);
        escrow.fundWithPermit(t, deadline, auth, "", p);
        assertEq(usdc.balanceOf(address(escrow)), AMOUNT);
    }

    function test_anExpiredOrReplayedPermitDoesNotFund() public {
        IFreelaXEscrowV2.FundTerms memory t = terms(ID, TERMS);
        uint64 deadline = uint64(T0 + 1 hours);
        bytes memory auth = sig(AUTH_KEY, escrow.fundDigest(t, 0, deadline));
        IFreelaXEscrowV2.Permit memory expired = permitFor(AMOUNT, T0 - 1);
        vm.prank(client);
        vm.expectRevert();
        escrow.fundWithPermit(t, deadline, auth, "", expired);

        IFreelaXEscrowV2.Permit memory p = permitFor(AMOUNT, T0 + 1 hours);
        vm.prank(client);
        escrow.fundWithPermit(t, deadline, auth, "", p);
        bytes32 id2 = keccak256("second");
        IFreelaXEscrowV2.FundTerms memory t2 = terms(id2, TERMS);
        bytes memory auth2 = sig(AUTH_KEY, escrow.fundDigest(t2, 0, deadline));
        vm.prank(client);
        vm.expectRevert();
        escrow.fundWithPermit(t2, deadline, auth2, "", p);
    }

    function test_pauseBlocksFundWithPermit() public {
        vm.prank(pauser);
        escrow.pause();
        IFreelaXEscrowV2.FundTerms memory t = terms(ID, TERMS);
        uint64 deadline = uint64(T0 + 1 hours);
        bytes memory auth = sig(AUTH_KEY, escrow.fundDigest(t, 0, deadline));
        IFreelaXEscrowV2.Permit memory p = permitFor(AMOUNT, T0 + 1 hours);
        vm.prank(client);
        vm.expectRevert();
        escrow.fundWithPermit(t, deadline, auth, "", p);
    }

    // ---- carried-over lifecycle, smoke ----

    function test_releaseAfterTheReviewWindowByAnyone() public {
        fundApproved(ID);
        submitWork(ID);
        vm.warp(escrow.getEscrow(ID).reviewDueAt);
        vm.prank(relayer);
        escrow.release(ID);
        assertEq(usdc.balanceOf(freelancer), AMOUNT);
    }
}

/// Item 2 invariant: whatever the sequence, a Disputed escrow past its deadline can always be closed by its fallback
/// arbiter, and the open-amount accounting equals the token balance held.
contract V2Handler is Test {
    FreelaXEscrowV2 public escrow;
    MockUSDC public usdc;
    uint256 internal authKey;
    address public client = makeAddr("hclient");
    address public freelancer = makeAddr("hfreelancer");
    address public arbiter;
    address public fallbackArbiter;
    bytes32[] public ids;

    constructor(FreelaXEscrowV2 e, MockUSDC u, uint256 ak, address arb, address fb) {
        escrow = e;
        usdc = u;
        authKey = ak;
        arbiter = arb;
        fallbackArbiter = fb;
        usdc.mint(client, 1_000_000e6);
        vm.prank(client);
        usdc.approve(address(e), type(uint256).max);
    }

    function idsLength() external view returns (uint256) {
        return ids.length;
    }

    function _sign(bytes32 digest) internal view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(authKey, digest);
        return abi.encodePacked(r, s, v);
    }

    function fund(uint256 amountSeed) external {
        bytes32 id = keccak256(abi.encode("v2", ids.length));
        IFreelaXEscrowV2.FundTerms memory t = IFreelaXEscrowV2.FundTerms({
            escrowId: id, client: client, freelancer: freelancer, token: address(usdc), amount: bound(amountSeed, 1, 2_000e6),
            fundingExpiresAt: uint64(block.timestamp + 1 hours), deliveryDueAt: uint64(block.timestamp + 7 days),
            reviewWindowHours: 72, maxRevisions: 2, highValueGrace: false, arbiter: arbiter, fallbackArbiter: fallbackArbiter,
            termsHash: keccak256(abi.encode(id))
        });
        uint64 deadline = uint64(block.timestamp + 1 hours);
        bytes memory s = _sign(escrow.fundDigest(t, 0, deadline));
        vm.prank(client);
        try escrow.fund(t, deadline, s) {
            ids.push(id);
        } catch {}
    }

    function submit(uint256 seed) external {
        if (ids.length == 0) return;
        bytes32 id = ids[seed % ids.length];
        IFreelaXEscrowV2.Escrow memory e = escrow.getEscrow(id);
        uint64 deadline = uint64(block.timestamp + 1 hours);
        bytes memory s = _sign(escrow.submitDigest(id, keccak256("ev"), e.submissionCount, e.authNonce, deadline));
        vm.prank(freelancer);
        try escrow.submit(id, keccak256("ev"), deadline, s) {} catch {}
    }

    function dispute(uint256 seed, bool byClient) external {
        if (ids.length == 0) return;
        vm.prank(byClient ? client : freelancer);
        try escrow.openDispute(ids[seed % ids.length], keccak256("r")) {} catch {}
    }

    function release(uint256 seed) external {
        if (ids.length == 0) return;
        vm.prank(client);
        try escrow.release(ids[seed % ids.length]) {} catch {}
    }

    function resolve(uint256 seed, bool toFreelancer, uint8 who) external {
        if (ids.length == 0) return;
        address[3] memory callers = [arbiter, fallbackArbiter, client];
        vm.prank(callers[who % 3]);
        try escrow.resolveDispute(ids[seed % ids.length], toFreelancer, keccak256("d")) {} catch {}
    }

    function warp(uint256 secondsSeed) external {
        vm.warp(block.timestamp + bound(secondsSeed, 1, 20 days));
    }
}

contract FreelaXEscrowV2InvariantTest is StdInvariant, BaseV2 {
    V2Handler internal handler;

    function setUp() public override {
        super.setUp();
        handler = new V2Handler(escrow, usdc, AUTH_KEY, arbiter, fallbackArbiter);
        targetContract(address(handler));
    }

    function invariant_openAmountEqualsHeldBalance() public view {
        assertEq(escrow.totalOpenAmount(), usdc.balanceOf(address(escrow)));
    }

    function invariant_everyOverdueDisputeHasAnExit() public {
        uint256 n = handler.idsLength();
        for (uint256 i = 0; i < n; i++) {
            bytes32 id = handler.ids(i);
            IFreelaXEscrowV2.Escrow memory e = escrow.getEscrow(id);
            if (e.status != IFreelaXEscrowV2.Status.Disputed) continue;
            assertEq(e.disputeDueAt, e.disputedAt + escrow.DISPUTE_WINDOW());
            uint256 snapshot = vm.snapshotState();
            vm.warp(uint256(e.disputeDueAt) + 1);
            vm.prank(e.fallbackArbiter);
            escrow.resolveDispute(id, true, keccak256("exit"));
            assertEq(uint8(escrow.getEscrow(id).status), uint8(IFreelaXEscrowV2.Status.Released));
            vm.revertToState(snapshot);
        }
    }
}
