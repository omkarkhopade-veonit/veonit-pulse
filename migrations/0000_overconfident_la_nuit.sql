CREATE TABLE `assignments` (
	`id` integer PRIMARY KEY NOT NULL,
	`employeeId` integer NOT NULL,
	`projectId` integer NOT NULL,
	`managerId` integer NOT NULL,
	`start` text NOT NULL,
	`end` text,
	FOREIGN KEY (`employeeId`) REFERENCES `employees`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`managerId`) REFERENCES `employees`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "assignment_dates" CHECK("assignments"."end" is null or "assignments"."end" >= "assignments"."start"),
	CONSTRAINT "different_manager" CHECK("assignments"."managerId" <> "assignments"."employeeId")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_current_assignment` ON `assignments` (`employeeId`) WHERE "assignments"."end" is null;--> statement-breakpoint
CREATE TABLE `customers` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`internal` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `customers_name_unique` ON `customers` (`name`);--> statement-breakpoint
CREATE TABLE `departments` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `departments_name_unique` ON `departments` (`name`);--> statement-breakpoint
CREATE TABLE `employees` (
	`id` integer PRIMARY KEY NOT NULL,
	`number` text NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`departmentId` integer NOT NULL,
	`locationId` integer NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`management` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`departmentId`) REFERENCES `departments`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`locationId`) REFERENCES `locations`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "normalized_email" CHECK("employees"."email"=lower(trim("employees"."email")))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `employees_number_unique` ON `employees` (`number`);--> statement-breakpoint
CREATE UNIQUE INDEX `employees_email_unique` ON `employees` (`email`);--> statement-breakpoint
CREATE TABLE `role_grants` (
	`employeeId` integer NOT NULL,
	`role` text NOT NULL,
	FOREIGN KEY (`employeeId`) REFERENCES `employees`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "valid_role" CHECK("role_grants"."role" in ('admin','employee','rm','leadership'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_grant` ON `role_grants` (`employeeId`,`role`);--> statement-breakpoint
CREATE TABLE `locations` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `locations_name_unique` ON `locations` (`name`);--> statement-breakpoint
CREATE TABLE `projects` (
	`id` integer PRIMARY KEY NOT NULL,
	`customerId` integer NOT NULL,
	`name` text NOT NULL,
	FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `customer_project` ON `projects` (`customerId`,`name`);