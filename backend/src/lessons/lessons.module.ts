import { Module } from "@nestjs/common";

import { ModulesModule } from "../modules/modules.module";
import { LessonsController } from "./lessons.controller";
import { LessonsService } from "./lessons.service";

@Module({
  imports: [ModulesModule],
  controllers: [LessonsController],
  providers: [LessonsService],
})
export class LessonsModule {}
