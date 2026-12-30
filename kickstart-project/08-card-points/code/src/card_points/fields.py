"""The 41 facts the source gives for each card, in its order, with a short label in English and Thai."""

GROUPS = [
    ("The card", "ตัวบัตร", [
        ("productBenefitType", "Main benefit", "ประเภทสิทธิประโยชน์เด่น"),
        ("productBenefitMain", "Benefits", "ลักษณะเด่น"),
        ("primaryAgeOfHolder", "Age", "อายุผู้สมัครบัตรหลัก"),
        ("minIncomePerMonthDisplay", "Lowest income and who can apply", "รายได้ขั้นต่ำและเงื่อนไขในการสมัคร"),
        ("interestFreePeriodDisplay", "Longest time without interest", "ระยะเวลาสูงสุดที่ปลอดดอกเบี้ย"),
        ("crditLineMax", "Highest credit line", "วงเงินสูงสุด")]),
    ("Fees", "ค่าธรรมเนียมทั่วไป", [
        ("primaryHolderEntranceFeeDisplay", "Joining fee", "ค่าธรรมเนียมแรกเข้า"),
        ("primaryHolderAnnualFee", "Yearly fee", "ค่าธรรมเนียมรายปี"),
        ("replacementCardFee", "New card if lost or broken", "ค่าออกบัตรใหม่ (หาย / ชำรุด)"),
        ("CostFXRisk", "Fee for paying in another currency", "ค่าความเสี่ยงจากการแปลงสกุลเงิน"),
        ("replacementCardFPinFee", "New PIN", "ค่าขอรหัสใหม่"),
        ("copyStatementFee", "Copy of a statement", "ค่าขอใบแจ้งยอดบัญชี"),
        ("TransactionVerifyFee", "Checking a payment", "ค่าขอตรวจสอบรายการ"),
        ("copySaleSlipFee", "Copy of a sales slip", "ค่าขอสำเนาใบบันทึกการขาย"),
        ("fineChequeReturn", "Returned cheque", "ค่าปรับกรณีเช็คถูกคืน"),
        ("GovernmentAgencyRelatedPaymentFee", "Paying tax and government fees", "ค่าธรรมเนียมชำระภาษีและหน่วยงานราชการ"),
        ("otherFee", "Other fees", "ค่าธรรมเนียมอื่น ๆ")]),
    ("Paying the bill", "การชำระเงิน", [
        ("freePaymentChannel", "Free ways to pay", "ช่องทางที่ไม่มีค่าธรรมเนียม"),
        ("directDebitFromAccountFee", "From an account at this bank", "หักบัญชีของผู้ให้บริการ"),
        ("directDebitFromAccountFeeOther", "From an account at another bank", "หักบัญชีของผู้ให้บริการอื่น"),
        ("BankCounterServiceFee", "At a branch of this bank", "ที่สาขาของผู้ให้บริการ"),
        ("BankCounterServiceFeeOther", "At a branch of another bank", "ที่สาขาของผู้ให้บริการอื่น"),
        ("CounterServiceFeeOther", "At a payment counter", "ที่จุดบริการรับชำระเงิน"),
        ("paymentOnlineFee", "Online or in the app", "ผ่านระบบออนไลน์"),
        ("paymentCDMATMFee", "At a machine", "ผ่านเครื่อง CDM / ATM"),
        ("paymentPhoneFee", "By phone", "ผ่านระบบโทรศัพท์อัตโนมัติ"),
        ("paymentChequeOrMoneyOrderFee", "By cheque or money order", "เช็คหรือธนาณัติทางไปรษณีย์"),
        ("paymentOtherChannelFee", "Another way", "ผ่านช่องทางอื่น ๆ")]),
    ("Paying late, or taking cash", "จ่ายช้าและถอนเงินสด", [
        ("minAmountRequiredPaymentDisplay", "Lowest payment each month", "ชำระขั้นต่ำ"),
        ("interestPenaltiyServiceFeeAndOtherChargeDisplay", "Interest", "ดอกเบี้ยรวมค่าธรรมเนียมการใช้วงเงิน"),
        ("debtCollectionFee", "Debt collection fee", "ค่าติดตามทวงถามหนี้"),
        ("InterestPenaltyServiceFeeAndOtherChargeCashAdvance", "Interest on cash", "ดอกเบี้ยเมื่อเบิกถอนเงินสด"),
        ("cashAdvanceFee", "Fee for taking cash", "ค่าธรรมเนียมเบิกถอนเงินสด"),
        ("cashAdvanceCondition", "Rules for taking cash", "เงื่อนไขการเบิกถอนเงินสด"),
        ("cashAdvanceAmountMin", "How much cash", "ยอดเงินที่ถอนได้")]),
    ("Extra cards", "บัตรเสริม", [
        ("supplementaryCardMax", "How many", "จำนวนสูงสุด"),
        ("supplementaryCardHolderAge", "Age", "อายุผู้สมัครบัตรเสริม"),
        ("supplementaryCardHolderEntranceFeeDisplay", "Joining fee", "ค่าธรรมเนียมแรกเข้า"),
        ("supplementaryCardHolderAnnualFeeFirstYear", "Yearly fee", "ค่าธรรมเนียมรายปี")]),
    ("Links", "ลิงก์", [
        ("url", "The bank's page for this card", "หน้าบัตรนี้บนเว็บธนาคาร"),
        ("feeurl", "The bank's page of fees", "หน้าค่าธรรมเนียมของธนาคาร")]),
]

LABELS = {key: (en, th) for _, _, rows in GROUPS for key, en, th in rows}
