const Investment = artifacts.require("Investment");

contract("Investment", (accounts) => {
  let investmentInstance;
  const owner = accounts[0];
  const user1 = accounts[1];
  const user2 = accounts[2];
  const admin = accounts[3];

  beforeEach(async () => {
    investmentInstance = await Investment.new({ from: owner });
  });

  it("should deploy successfully", async () => {
    assert.ok(investmentInstance.address);
  });

  it("should set the owner correctly", async () => {
    const contractOwner = await investmentInstance.owner();
    assert.equal(contractOwner, owner);
  });

  it("should allow owner to add admin", async () => {
    await investmentInstance.addAdmin(admin, { from: owner });
    const isAdmin = await investmentInstance.isAdmin(admin);
    assert.isTrue(isAdmin);
  });

  it("should not allow non-owner to add admin", async () => {
    try {
      await investmentInstance.addAdmin(admin, { from: user1 });
      assert.fail("Expected error not received");
    } catch (error) {
      assert(error.message.includes("Only owner can call this function"));
    }
  });

  it("should allow user to make investment", async () => {
    const investmentAmount = web3.utils.toWei("1", "ether");
    
    const result = await investmentInstance.invest({
      from: user1,
      value: investmentAmount
    });
    
    // Check event was emitted
    assert.equal(result.logs.length, 1);
    assert.equal(result.logs[0].event, "InvestmentMade");
    assert.equal(result.logs[0].args.investor, user1);
    assert.equal(result.logs[0].args.amount.toString(), investmentAmount);
    assert.equal(result.logs[0].args.investmentId.toString(), "1");
    
    // Check investment details
    const investment = await investmentInstance.investments(1);
    assert.equal(investment.investor, user1);
    assert.equal(investment.amount.toString(), investmentAmount);
    assert.equal(investment.id.toString(), "1");
    assert.isFalse(investment.withdrawn);
  });

  it("should not allow investment below minimum", async () => {
    const investmentAmount = web3.utils.toWei("0.001", "ether");
    
    try {
      await investmentInstance.invest({
        from: user1,
        value: investmentAmount
      });
      assert.fail("Expected error not received");
    } catch (error) {
      assert(error.message.includes("Investment amount too low"));
    }
  });

  it("should calculate return correctly", async () => {
    const investmentAmount = web3.utils.toWei("1", "ether");
    
    // Make investment
    await investmentInstance.invest({
      from: user1,
      value: investmentAmount
    });
    
    // Calculate return (should be principal + 5% interest for full year)
    const returnValue = await investmentInstance.calculateReturn(1, { from: user1 });
    const expectedReturn = web3.utils.toWei("1.05", "ether"); // 1 ETH + 5% interest
    assert.equal(returnValue.toString(), expectedReturn);
  });

  it("should allow user to withdraw after maturity", async () => {
    const investmentAmount = web3.utils.toWei("1", "ether");
    
    // Make investment
    await investmentInstance.invest({
      from: user1,
      value: investmentAmount
    });
    
    // Move time forward to simulate maturity (365 days)
    await network.provider.send("evm_increaseTime", [365 * 24 * 60 * 60]);
    await network.provider.send("evm_mine");
    
    // Withdraw investment
    const result = await investmentInstance.withdraw(1, { from: user1 });
    
    // Check event was emitted
    assert.equal(result.logs.length, 1);
    assert.equal(result.logs[0].event, "WithdrawalMade");
    assert.equal(result.logs[0].args.investor, user1);
  });

  it("should not allow withdrawal before maturity", async () => {
    const investmentAmount = web3.utils.toWei("1", "ether");
    
    // Make investment
    await investmentInstance.invest({
      from: user1,
      value: investmentAmount
    });
    
    // Try to withdraw immediately (should fail)
    try {
      await investmentInstance.withdraw(1, { from: user1 });
      assert.fail("Expected error not received");
    } catch (error) {
      assert(error.message.includes("Investment period not completed"));
    }
  });

  it("should allow admin to update settings", async () => {
    // Add admin
    await investmentInstance.addAdmin(admin, { from: owner });
    
    // Update interest rate
    await investmentInstance.setInterestRate(10, { from: admin });
    const newRate = await investmentInstance.interestRate();
    assert.equal(newRate.toString(), "10");
  });

  it("should not allow non-admin to update settings", async () => {
    try {
      await investmentInstance.setInterestRate(10, { from: user1 });
      assert.fail("Expected error not received");
    } catch (error) {
      assert(error.message.includes("Only admin can call this function"));
    }
  });
});