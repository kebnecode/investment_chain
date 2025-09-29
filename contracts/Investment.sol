// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract Investment {
    struct InvestmentInfo {
        uint256 id;
        address investor;
        uint256 amount;
        uint256 timestamp;
        bool withdrawn;
    }

    struct Investor {
        address addr;
        uint256 totalInvested;
        uint256 totalWithdrawn;
        uint256 investmentCount;
    }

    address public owner;
    uint256 public investmentCounter;
    uint256 public minimumInvestment = 0.01 ether;
    uint256 public maximumInvestment = 100 ether;
    uint256 public interestRate = 5; // 5% per year
    uint256 public investmentDuration = 365 days; // 1 year

    mapping(uint256 => InvestmentInfo) public investments;
    mapping(address => Investor) public investors;
    mapping(address => bool) public isAdmin;

    event InvestmentMade(address indexed investor, uint256 amount, uint256 investmentId);
    event WithdrawalMade(address indexed investor, uint256 amount, uint256 investmentId);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }

    modifier onlyAdmin() {
        require(isAdmin[msg.sender] || msg.sender == owner, "Only admin can call this function");
        _;
    }

    constructor() {
        owner = msg.sender;
        isAdmin[owner] = true;
        investmentCounter = 0;
    }

    function addAdmin(address _admin) public onlyOwner {
        isAdmin[_admin] = true;
    }

    function removeAdmin(address _admin) public onlyOwner {
        isAdmin[_admin] = false;
    }

    function setInterestRate(uint256 _rate) public onlyAdmin {
        require(_rate <= 50, "Interest rate too high"); // Max 50%
        interestRate = _rate;
    }

    function setInvestmentDuration(uint256 _duration) public onlyAdmin {
        require(_duration <= 3650 days, "Duration too long"); // Max 10 years
        investmentDuration = _duration;
    }

    function setMinimumInvestment(uint256 _amount) public onlyAdmin {
        minimumInvestment = _amount;
    }

    function setMaximumInvestment(uint256 _amount) public onlyAdmin {
        maximumInvestment = _amount;
    }

    function invest() public payable {
        require(msg.value >= minimumInvestment, "Investment amount too low");
        require(msg.value <= maximumInvestment, "Investment amount too high");

        investmentCounter++;
        
        investments[investmentCounter] = InvestmentInfo({
            id: investmentCounter,
            investor: msg.sender,
            amount: msg.value,
            timestamp: block.timestamp,
            withdrawn: false
        });

        investors[msg.sender].addr = msg.sender;
        investors[msg.sender].totalInvested += msg.value;
        investors[msg.sender].investmentCount++;

        emit InvestmentMade(msg.sender, msg.value, investmentCounter);
    }

    function calculateReturn(uint256 _investmentId) public view returns (uint256) {
        InvestmentInfo storage inv = investments[_investmentId];
        require(inv.investor == msg.sender || isAdmin[msg.sender] || msg.sender == owner, "Not authorized");
        require(!inv.withdrawn, "Investment already withdrawn");

        uint256 timePassed = block.timestamp - inv.timestamp;
        if (timePassed > investmentDuration) {
            timePassed = investmentDuration;
        }

        uint256 interest = (inv.amount * interestRate * timePassed) / (365 days * 100);
        return inv.amount + interest;
    }

    function withdraw(uint256 _investmentId) public {
        InvestmentInfo storage inv = investments[_investmentId];
        require(inv.investor == msg.sender, "Not your investment");
        require(!inv.withdrawn, "Investment already withdrawn");
        require(block.timestamp >= inv.timestamp + investmentDuration, "Investment period not completed");

        uint256 returnValue = calculateReturn(_investmentId);
        inv.withdrawn = true;
        investors[msg.sender].totalWithdrawn += returnValue;

        payable(msg.sender).transfer(returnValue);
        emit WithdrawalMade(msg.sender, returnValue, _investmentId);
    }

    function getInvestmentDetails(uint256 _investmentId) public view returns (
        uint256 id,
        address investor,
        uint256 amount,
        uint256 timestamp,
        bool withdrawn,
        uint256 returnValue
    ) {
        InvestmentInfo storage inv = investments[_investmentId];
        require(inv.investor == msg.sender || isAdmin[msg.sender] || msg.sender == owner, "Not authorized");
        
        return (
            inv.id,
            inv.investor,
            inv.amount,
            inv.timestamp,
            inv.withdrawn,
            inv.withdrawn ? 0 : calculateReturn(_investmentId)
        );
    }

    function getUserInvestments(address _user) public view returns (uint256[] memory) {
        require(_user == msg.sender || isAdmin[msg.sender] || msg.sender == owner, "Not authorized");
        
        uint256[] memory userInvestments = new uint256[](investors[_user].investmentCount);
        uint256 counter = 0;
        
        for (uint256 i = 1; i <= investmentCounter; i++) {
            if (investments[i].investor == _user) {
                userInvestments[counter] = i;
                counter++;
            }
        }
        
        return userInvestments;
    }

    function getContractBalance() public view onlyAdmin returns (uint256) {
        return address(this).balance;
    }

    // Emergency withdrawal function for owner
    function emergencyWithdraw() public onlyOwner {
        payable(owner).transfer(address(this).balance);
    }

    // Fallback function to receive Ether
    receive() external payable {}
}