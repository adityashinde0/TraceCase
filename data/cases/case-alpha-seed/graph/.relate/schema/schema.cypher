CREATE CONSTRAINT `constraint_unique_Case_caseId` FOR (n:`Case`) REQUIRE (n.`caseId`) IS UNIQUE;
CREATE CONSTRAINT `constraint_unique_ChurnEvent_churnEventId` FOR (n:`ChurnEvent`) REQUIRE (n.`churnEventId`) IS UNIQUE;
CREATE CONSTRAINT `constraint_unique_Complaint_complaintId` FOR (n:`Complaint`) REQUIRE (n.`complaintId`) IS UNIQUE;
CREATE CONSTRAINT `constraint_unique_Customer_customerId` FOR (n:`Customer`) REQUIRE (n.`customerId`) IS UNIQUE;
CREATE CONSTRAINT `constraint_unique_ProductIssue_issueId` FOR (n:`ProductIssue`) REQUIRE (n.`issueId`) IS UNIQUE;
CREATE CONSTRAINT `constraint_unique_SourceFile_sourceFileId` FOR (n:`SourceFile`) REQUIRE (n.`sourceFileId`) IS UNIQUE;
CREATE CONSTRAINT `constraint_unique_SourceRecord_recordId` FOR (n:`SourceRecord`) REQUIRE (n.`recordId`) IS UNIQUE;
